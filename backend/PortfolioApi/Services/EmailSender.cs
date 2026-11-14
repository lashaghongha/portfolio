using System.Net;
using System.Net.Http.Json;
using System.Net.Mail;
using System.Text.Json;

namespace PortfolioApi.Services;

// Sends contact-form messages. Prefers the Resend HTTP API (works over HTTPS, so
// it is not blocked by hosts that firewall outbound SMTP like Railway), and falls
// back to SMTP when Resend is not configured. All settings come from environment
// variables so no secrets live in source.
//
// Recommended (Resend — https://resend.com, free, no SMTP ports needed):
//   RESEND_API_KEY   your Resend API key
//   CONTACT_TO       where messages are delivered (your inbox)
//   RESEND_FROM      sender (optional, default "Portfolio <onboarding@resend.dev>")
//
// Alternative (SMTP — only where outbound SMTP is allowed):
//   SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM / CONTACT_TO
public sealed class EmailSender
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(15) };

    private readonly string? _resendKey;
    private readonly string _resendFrom;

    private readonly string? _host;
    private readonly int _port;
    private readonly string? _user;
    private readonly string? _pass;
    private readonly string _smtpFrom;

    private readonly string _to;
    private readonly ILogger<EmailSender> _logger;

    public EmailSender(ILogger<EmailSender> logger)
    {
        _logger = logger;

        _resendKey = Env("RESEND_API_KEY");
        _resendFrom = Env("RESEND_FROM") ?? "Portfolio <onboarding@resend.dev>";

        _host = Env("SMTP_HOST");
        _port = int.TryParse(Env("SMTP_PORT"), out var p) ? p : 587;
        _user = Env("SMTP_USER");
        _pass = Env("SMTP_PASS");
        _smtpFrom = Env("SMTP_FROM") ?? _user ?? string.Empty;

        _to = Env("CONTACT_TO") ?? _smtpFrom;
    }

    private bool ResendConfigured => !string.IsNullOrWhiteSpace(_resendKey) && !string.IsNullOrWhiteSpace(_to);
    private bool SmtpConfigured =>
        !string.IsNullOrWhiteSpace(_host) && !string.IsNullOrWhiteSpace(_smtpFrom) && !string.IsNullOrWhiteSpace(_to);

    public bool IsConfigured => ResendConfigured || SmtpConfigured;

    public string FromAddress => ResendConfigured ? _resendFrom : _smtpFrom;

    // Sends the contact message. Returns true when delivered, false when email is
    // not configured (caller treats that as a soft success + log).
    public async Task<bool> SendContactAsync(string name, string fromEmail, string message, CancellationToken ct = default)
    {
        var subject = $"Portfolio contact from {name}";
        var body = $"Name: {name}\nEmail: {fromEmail}\n\n{message}";

        if (ResendConfigured)
        {
            await SendViaResendAsync(subject, body, fromEmail, ct);
            _logger.LogInformation("Contact email delivered via Resend to {To} for {Name}", _to, name);
            return true;
        }

        if (SmtpConfigured)
        {
            await SendViaSmtpAsync(name, fromEmail, subject, body, ct);
            _logger.LogInformation("Contact email delivered via SMTP to {To} for {Name}", _to, name);
            return true;
        }

        _logger.LogInformation("Email not configured. Contact from {Name} <{Email}>", name, fromEmail);
        return false;
    }

    private async Task SendViaResendAsync(string subject, string body, string replyTo, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
        req.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _resendKey);
        req.Content = JsonContent.Create(new
        {
            from = _resendFrom,
            to = new[] { _to },
            subject,
            text = body,
            reply_to = replyTo,
        });

        using var res = await Http.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode)
        {
            var detail = await res.Content.ReadAsStringAsync(ct);
            // Surface the provider's message (e.g. invalid key, unverified sender).
            string? providerMessage = null;
            try
            {
                using var doc = JsonDocument.Parse(detail);
                if (doc.RootElement.TryGetProperty("message", out var m)) providerMessage = m.GetString();
            }
            catch (JsonException) { /* non-JSON body */ }
            throw new InvalidOperationException($"Resend error ({(int)res.StatusCode}): {providerMessage ?? detail}");
        }
    }

    private async Task SendViaSmtpAsync(string name, string fromEmail, string subject, string body, CancellationToken ct)
    {
        using var mail = new MailMessage
        {
            From = new MailAddress(_smtpFrom, $"{name} (portfolio)"),
            Subject = subject,
            Body = body,
            IsBodyHtml = false,
        };
        mail.To.Add(_to);
        mail.ReplyToList.Add(new MailAddress(fromEmail, name));

        using var client = new SmtpClient(_host!, _port)
        {
            EnableSsl = true,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            Timeout = 15000,
        };
        if (!string.IsNullOrWhiteSpace(_user))
            client.Credentials = new NetworkCredential(_user, _pass);

        using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        cts.CancelAfter(TimeSpan.FromSeconds(15));
        await client.SendMailAsync(mail, cts.Token);
    }

    private static string? Env(string key)
    {
        var value = Environment.GetEnvironmentVariable(key);
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
