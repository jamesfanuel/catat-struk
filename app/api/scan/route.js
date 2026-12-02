import { NextResponse } from 'next/server';

const CATEGORIES = [
  'Food n Beverages',
  'Self Reward',
  'Emergency',
  'Utility',
];

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: 'GEMINI_API_KEY belum diatur di server (.env / Vercel).' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { imageBase64: rawImg, model = 'gemini-flash-lite-latest', today } = body;
    if (!rawImg) {
      return NextResponse.json({ ok: false, error: 'Gambar struk kosong.' }, { status: 400 });
    }
    const mimeMatch = String(rawImg).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const imageBase64 = String(rawImg).replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');

    const fallbackDate = /^\d{4}-\d{2}-\d{2}$/.test(today || '')
      ? today
      : new Date().toISOString().slice(0, 10);

    const prompt = `Kamu adalah asisten pencatat keuangan Indonesia yang ahli membaca struk cetak maupun nota tulisan tangan. Baca gambar struk/nota pembayaran ini dan ekstrak datanya ke JSON valid dengan struktur persis berikut:
{
  "merchant": "nama toko/bengkel/merchant (lihat kop/stempel jika ada)",
  "date": "YYYY-MM-DD (konversi format DD-MM-YY atau DD/MM/YY jika ada; gunakan ${fallbackDate} jika tidak terbaca)",
  "category": "salah satu dari: Food n Beverages, Self Reward, Emergency, Utility",
  "total": 0,
  "tax": 0,
  "service": 0,
  "taxPct": 0,
  "servicePct": 0,
  "paymentMethod": "salah satu dari: QRIS, Tunai, Debit, Kredit, E-Wallet, Transfer",
  "items": [
    { "name": "nama item", "qty": 1, "price": 0 }
  ],
  "notes": "ringkasan singkat 2-4 kata"
}
Aturan penting:
- Jika harga tertulis memakai 'K' atau 'rb' (misal 350K, 80K, 980K), konversi menjadi angka penuh Rupiah (350000, 80000, 980000).
- Pastikan total, tax, service, dan price berupa angka bulat Rupiah >= 0 tanpa titik/koma.
- Untuk setiap item, "price" WAJIB merupakan TOTAL HARGA baris item tersebut (qty x harga satuan), BUKAN harga satuan jika qty > 1.
- Jika di struk tertulis persentase service charge (misal "Service 5%") atau pajak/PB1/PPN (misal "PB1 10%", "Tax 10%", "PPN 11%"), isi angka persennya ke "servicePct" / "taxPct" (misal 5, 10, 11). Jika tidak ada, isi 0.`;

    const candidates = [
      model,
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ].filter((v, i, arr) => v && arr.indexOf(v) === i);

    let parsed = null;
    let lastStatus = 500;
    let lastErrText = '';
    for (const m of candidates) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const gemRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });
      if (!gemRes.ok) {
        lastStatus = gemRes.status;
        lastErrText = await gemRes.text().catch(() => '');
        if (![404, 429, 500, 502, 503, 504].includes(gemRes.status)) break;
        await new Promise((r) => setTimeout(r, 350));
        continue;
      }

      const json = await gemRes.json().catch(() => null);
      const parts = json?.candidates?.[0]?.content?.parts || [];
      const textPart = parts.find((p) => !p?.thought && typeof p?.text === 'string') || parts[parts.length - 1];
      const rawText = String(textPart?.text || '').trim();
      if (!rawText) {
        lastStatus = 502;
        lastErrText = 'Respon Gemini kosong.';
        continue;
      }
      try {
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
        const obj = JSON.parse(cleaned);
        parsed = Array.isArray(obj) ? obj[0] : obj;
        if (parsed && typeof parsed === 'object') break;
      } catch (parseErr) {
        lastStatus = 502;
        lastErrText = `JSON parse gagal: ${parseErr.message}`;
      }
    }

    if (!parsed || typeof parsed !== 'object') {
      return NextResponse.json(
        { ok: false, error: `Gemini API error (${lastStatus}): ${lastErrText.slice(0, 160)}` },
        { status: lastStatus }
      );
    }
    const rawTotal = Math.max(0, Math.round(Number(parsed.total) || 0));
    const rawTax = Math.max(0, Math.round(Number(parsed.tax) || 0));
    const rawService = Math.max(0, Math.round(Number(parsed.service) || 0));
    let normalizedItems = Array.isArray(parsed.items)
      ? parsed.items.map((i) => ({
        name: String(i.name || ''),
        qty: Math.max(1, Math.round(Number(i.qty) || 1)),
        price: Math.max(0, Math.round(Number(i.price) || 0)),
      }))
      : [];

    // Jika AI menuliskan harga satuan pada item qty > 1, konversi ke total baris (qty * price)
    if (rawTotal > 0 && normalizedItems.some((i) => i.qty > 1)) {
      const expectedSub = Math.max(0, rawTotal - rawTax - rawService);
      const sumAsLine = normalizedItems.reduce((s, i) => s + i.price, 0);
      const sumAsUnit = normalizedItems.reduce((s, i) => s + i.qty * i.price, 0);
      if (Math.abs(sumAsUnit - expectedSub) < Math.abs(sumAsLine - expectedSub)) {
        normalizedItems = normalizedItems.map((i) => ({
          ...i,
          price: i.qty > 1 ? i.qty * i.price : i.price,
        }));
      }
    }

    return NextResponse.json({
      ok: true,
      data: {
        merchant: parsed.merchant || 'Struk Belanja',
        date: /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : fallbackDate,
        category: CATEGORIES.includes(parsed.category) ? parsed.category : 'Food n Beverages',
        total: rawTotal,
        tax: rawTax,
        service: rawService,
        taxPct: Math.max(0, Number(parsed.taxPct) || 0),
        servicePct: Math.max(0, Number(parsed.servicePct) || 0),
        paymentMethod: parsed.paymentMethod || 'QRIS',
        items: normalizedItems,
        notes: parsed.notes || '',
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || 'Gagal memindai struk' }, { status: 500 });
  }
}
