import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

const String defaultAppUrl = 'https://catat-struk.vercel.app';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const CatatStrukWebApp());
}

class CatatStrukWebApp extends StatelessWidget {
  const CatatStrukWebApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CatatStruk',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0F766E)),
      ),
      home: const WebShellScreen(),
    );
  }
}

class WebShellScreen extends StatefulWidget {
  const WebShellScreen({super.key});

  @override
  State<WebShellScreen> createState() => _WebShellScreenState();
}

class _WebShellScreenState extends State<WebShellScreen> {
  late final WebViewController _controller;
  final ImagePicker _picker = ImagePicker();
  String _currentUrl = defaultAppUrl;
  bool _ready = false;
  bool _loading = true;
  bool _hasError = false;

  @override
  void initState() {
    super.initState();
    _initWebView();
  }

  Future<void> _initWebView() async {
    final prefs = await SharedPreferences.getInstance();
    final savedUrl = prefs.getString('catatstruk_app_url') ?? defaultAppUrl;
    _currentUrl = savedUrl;

    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setUserAgent('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36 CatatStrukApp/Android')
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageStarted: (_) {
            if (mounted) setState(() { _loading = true; _hasError = false; });
          },
          onPageFinished: (_) {
            if (mounted) setState(() => _loading = false);
          },
          onWebResourceError: (_) {
            if (mounted) setState(() { _loading = false; _hasError = true; });
          },
        ),
      );

    if (controller.platform is AndroidWebViewController) {
      final androidCtrl = controller.platform as AndroidWebViewController;
      await androidCtrl.setMediaPlaybackRequiresUserGesture(false);
      await androidCtrl.setOnShowFileSelector(_handleFileSelect);
      await androidCtrl.setGeolocationPermissionsPromptCallbacks(
        onShowPrompt: (request) async => const GeolocationPermissionsResponse(allow: true, retain: true),
      );
    }

    _controller = controller;
    if (mounted) setState(() => _ready = true);
    await _controller.loadRequest(Uri.parse(_currentUrl));
  }

  Future<List<String>> _handleFileSelect(FileSelectorParams params) async {
    final isCamera = params.isCaptureEnabled;
    final XFile? file = await _picker.pickImage(
      source: isCamera ? ImageSource.camera : ImageSource.gallery,
      imageQuality: 85,
    );
    if (file == null) return [];
    return [Uri.file(file.path).toString()];
  }

  Future<void> _changeServerUrl() async {
    final ctrl = TextEditingController(text: _currentUrl);
    final next = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Server URL CatatStruk'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(
            hintText: 'https://catat-struk.vercel.app',
            labelText: 'URL Web App',
          ),
          keyboardType: TextInputType.url,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
          FilledButton(onPressed: () => Navigator.pop(ctx, ctrl.text.trim()), child: const Text('Simpan')),
        ],
      ),
    );
    if (next != null && next.startsWith('http')) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('catatstruk_app_url', next);
      setState(() {
        _currentUrl = next;
        _hasError = false;
        _loading = true;
      });
      await _controller.loadRequest(Uri.parse(next));
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (await _controller.canGoBack()) {
          await _controller.goBack();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFF8FAFC),
        body: SafeArea(
          child: Stack(
            children: [
              if (_ready && !_hasError) WebViewWidget(controller: _controller),
              if (_hasError)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.wifi_off_rounded, size: 54, color: Color(0xFF0F766E)),
                        const SizedBox(height: 12),
                        const Text('Tidak dapat terhubung ke server', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 6),
                        Text(_currentUrl, textAlign: TextAlign.center, style: const TextStyle(color: Colors.grey)),
                        const SizedBox(height: 18),
                        FilledButton(
                          onPressed: () {
                            setState(() { _hasError = false; _loading = true; });
                            _controller.reload();
                          },
                          child: const Text('Coba Lagi'),
                        ),
                        const SizedBox(height: 8),
                        TextButton(onPressed: _changeServerUrl, child: const Text('Ubah URL Server')),
                      ],
                    ),
                  ),
                ),
              if (_loading)
                const LinearProgressIndicator(color: Color(0xFF0F766E), minHeight: 3),
            ],
          ),
        ),
      ),
    );
  }
}
