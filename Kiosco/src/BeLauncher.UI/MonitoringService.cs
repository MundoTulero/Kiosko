using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Threading;
using SocketIOClient;
using Serilog;

namespace BeLauncher.UI;

public class MonitoringService : IDisposable
{
    private readonly SocketIOClient.SocketIO _socket;
    private readonly long _userId;
    private readonly DispatcherTimer _screenTimer;
    private bool _isMonitoringActive = false;

    public event Action<string>? OnChatMessageReceived;

    public MonitoringService(string serverUrl, long userId)
    {
        _userId = userId;
        _socket = new SocketIOClient.SocketIO(serverUrl);

        _socket.OnConnected += async (sender, e) =>
        {
            Log.Information("Monitoring Socket CONNECTED. User: {UserId}. Socket ID: {Id}", _userId, _socket.Id);
            await _socket.EmitAsync("join-room", _userId);
        };

        _socket.OnDisconnected += (sender, e) =>
        {
            Log.Warning("Monitoring Socket DISCONNECTED. Reason: {Reason}", e);
        };

        _socket.OnError += (sender, e) =>
        {
            Log.Error("Monitoring Socket ERROR: {Error}", e);
        };

        _socket.On("monitoring-request", response =>
        {
            try
            {
                Log.Information("Raw monitoring-request: {Data}", response.ToString());
                var data = response.GetValue<MonitoringRequest>();
                if (data != null)
                {
                    _isMonitoringActive = data.Active;
                    Log.Information("Monitoring request processed. Active: {Status}", _isMonitoringActive);
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error parsing monitoring-request");
            }
        });

        _socket.On("new-chat-message", response =>
        {
            try
            {
                Log.Information("Raw new-chat-message: {Data}", response.ToString());
                var data = response.GetValue<ChatMessage>();
                if (data != null && data.FromAdmin)
                {
                    OnChatMessageReceived?.Invoke(data.Message);
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error parsing new-chat-message");
            }
        });

        _screenTimer = new DispatcherTimer
        {
            Interval = TimeSpan.FromSeconds(1.0) // Aumentar frecuencia a 1s
        };
        _screenTimer.Tick += async (s, e) => await CaptureAndSendScreen();
        _screenTimer.Start();
    }

    public async Task ConnectAsync()
    {
        try
        {
            await _socket.ConnectAsync();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error connecting to monitoring socket");
        }
    }

    private async Task CaptureAndSendScreen()
    {
        if (!_socket.Connected) return;
        
        // Log periódico de estado (cada 30s aprox, o solo si cambia)
        // Para no saturar, logueamos solo si está activo
        if (_isMonitoringActive)
        {
            // Log.Debug("Capturando pantalla para usuario {UserId}", _userId);
        }
        else
        {
            return;
        }

        try
        {
            // Capturar pantalla primaria
            int width = (int)SystemParameters.PrimaryScreenWidth;
            int height = (int)SystemParameters.PrimaryScreenHeight;

            if (width == 0 || height == 0) 
            {
                Log.Warning("Dimensiones de pantalla inválidas: {W}x{H}", width, height);
                return;
            }

            using var bitcoin = new Bitmap(width, height);
            using (var g = Graphics.FromImage(bitcoin))
            {
                g.CopyFromScreen(0, 0, 0, 0, bitcoin.Size);
            }

            // Redimensionar para ahorrar ancho de banda (e.g. 50%)
            int newWidth = width / 2;
            int newHeight = height / 2;
            using var resized = new Bitmap(bitcoin, newWidth, newHeight);

            using var ms = new MemoryStream();
            // Comprimir como JPEG con calidad media
            var encoder = GetEncoder(ImageFormat.Jpeg);
            var qualityEncoder = System.Drawing.Imaging.Encoder.Quality;
            var encoderParameters = new EncoderParameters(1);
            encoderParameters.Param[0] = new EncoderParameter(qualityEncoder, 50L);

            resized.Save(ms, encoder, encoderParameters);
            byte[] byteImage = ms.ToArray();
            string base64Image = Convert.ToBase64String(byteImage);

            await _socket.EmitAsync("screen-frame", new { userId = _userId, frame = base64Image });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error capturing/sending screen");
        }
    }

    private ImageCodecInfo GetEncoder(ImageFormat format)
    {
        ImageCodecInfo[] codecs = ImageCodecInfo.GetImageDecoders();
        foreach (ImageCodecInfo codec in codecs)
        {
            if (codec.FormatID == format.Guid)
            {
                return codec;
            }
        }
        return null;
    }

    public async Task SendChatMessage(string message)
    {
        if (_socket.Connected)
        {
            await _socket.EmitAsync("chat-message", new { userId = _userId, message, fromAdmin = false });
        }
    }

    public void Dispose()
    {
        _screenTimer.Stop();
        _socket.DisconnectAsync().Wait();
        _socket.Dispose();
    }
}

public class MonitoringRequest
{
    [System.Text.Json.Serialization.JsonPropertyName("active")]
    public bool Active { get; set; }
}

public class ChatMessage
{
    [System.Text.Json.Serialization.JsonPropertyName("message")]
    public string Message { get; set; }
    
    [System.Text.Json.Serialization.JsonPropertyName("fromAdmin")]
    public bool FromAdmin { get; set; }
}

