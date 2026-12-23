import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';

export const metadata = {
  title: "Privacy Policy",
  description: "Learn how Carpenterwala collects, safeguards, processes, and protects your data across carpenterwala.com and our AI Assistant / MCP Connectors (ChatGPT, Claude, Glama).",
  alternates: {
    canonical: 'https://carpenterwala.com/privacy',
  },
};

export default function PrivacyPolicy() {
  return (
    <div className="container animate-fade-in" style={{ padding: "2rem 2rem 4rem 2rem", maxWidth: "920px" }}>
      <Breadcrumbs items={[
        { name: "Home", url: "/" },
        { name: "Privacy Policy", url: "/privacy" }
      ]} />
      <h1 className="text-gradient" style={{ fontSize: "3rem", marginBottom: "1rem" }}>Privacy Policy</h1>
      <p style={{ marginBottom: "2rem", fontSize: "1.05rem", opacity: 0.75 }}>
        Applies to <strong>carpenterwala.com</strong>, Customer &amp; Professional Portals, Digital Warranty Locker, and Carpenterwala AI Assistant / Remote MCP Connectors (ChatGPT, Claude, Glama, and MCP-compatible clients).
      </p>

      <div className="glass" style={{ padding: "3rem", lineHeight: "1.8", color: "var(--foreground)" }}>
        <p style={{ marginBottom: "2rem", fontSize: "1.05rem", opacity: 0.85 }}>
          <strong>Effective Date: December 7, 2026</strong>
        </p>

        {/* 1. Introduction */}
        <section id="introduction" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>1. Introduction &amp; Scope</h2>
          <p style={{ marginBottom: "1rem" }}>
            Welcome to <strong>Carpenterwala Marketplace</strong> (&ldquo;Carpenterwala&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;), owned and operated by <strong>Sachidanand Singh</strong>. We operate <strong>https://carpenterwala.com</strong> and our Remote Model Context Protocol (MCP) server at <strong>https://carpenterwala.com/api/mcp</strong> (collectively, the &ldquo;Service&rdquo;).
          </p>
          <p style={{ marginBottom: "1rem" }}>
            This Privacy Policy explains what data we collect, how we process and safeguard it, which third-party sub-processors handle it, how data flows when you connect Carpenterwala to third-party AI assistants (such as OpenAI ChatGPT, Anthropic Claude, or Glama), and how you can access, export, revoke, or delete your information.
          </p>
          <p>
            <strong>Zero Data Selling &amp; No AI Model Training:</strong> Carpenterwala does <strong>not</strong> sell or rent your personal data to advertisers or data brokers, and we do <strong>not</strong> use your personal information, bookings, or uploaded warranty documents to train foundation AI models.
          </p>
        </section>

        {/* 2. Data We Collect */}
        <section id="data-collected" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>2. Information We Collect</h2>
          <p style={{ marginBottom: "1rem" }}>
            We collect only the minimum information required to connect homeowners with verified local professionals, manage appliance warranties, and secure our platform:
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <li><strong>Account &amp; Identity Data:</strong> Name, email address, and 10-digit Indian mobile number used for passwordless OTP authentication, bookings, and account management.</li>
            <li><strong>Service Booking &amp; Inquiry Data:</strong> City, neighborhood/locality, PIN code, service trade (carpentry, painting, plumbing, electrical), repair description, preferred appointment timing, and customer reviews/ratings.</li>
            <li><strong>Digital Warranty Locker Data:</strong> Appliance/furniture category, brand/model name, purchase date, warranty start date, warranty duration, serial/invoice notes, and any receipt, tax invoice, or warranty card files you explicitly upload.</li>
            <li><strong>Service Professional (Pro) Profile &amp; Onboarding Data:</strong> Full name, mobile number, email, trade, city/locality, years of experience, availability status, and temporary KYC verification documents (subject to our 90-day auto-purge policy in Section 7).</li>
            <li><strong>Technical &amp; Abuse-Prevention Telemetry:</strong> IP addresses, request timestamps, ephemeral MCP session identifiers (<code>Mcp-Session-Id</code>), and SHA-256 hashed phone identifiers used strictly for sliding-window rate limiting and DDoS/abuse protection.</li>
          </ul>
        </section>

        {/* 3. AI Assistants, Plugins & Remote MCP Server Data Practices */}
        <section id="ai-mcp-connectors" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>3. AI Assistants, Plugins &amp; Remote MCP Server Data Practices</h2>
          <p style={{ marginBottom: "1rem" }}>
            When you interact with Carpenterwala through an AI assistant or MCP client (such as <strong>ChatGPT / OpenAI Plugins</strong>, <strong>Claude Connectors</strong>, <strong>Glama</strong>, or a local MCP client), our Remote MCP Server processes only the specific tool parameters sent by your AI assistant for your active request:
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <li>
              <strong>Public (Unauthenticated) Tools:</strong> Queries for verified Bangalore professionals, standard labor rate cards, painting/utility cost calculators, payment guidelines, and pro onboarding initiation/status checks (via secret session token) do not require OAuth sign-in. Only the parameters you provide in the prompt (for example, trade, locality, or technician onboarding details) are transmitted to Carpenterwala.
            </li>
            <li>
              <strong>Authenticated OAuth 2.1 + PKCE Tools:</strong> Accessing your personal bookings, digital warranty locker, reviews, or technician lead inbox requires explicit sign-in via our OAuth 2.1 Authorization Code + PKCE (S256) consent screen at <code>/oauth/authorize</code> using a 6-digit Email OTP (or registered Indian mobile identifier). Authorization codes expire after <strong>10 minutes</strong>, and encrypted Bearer access tokens are scoped strictly to your role (<code>customer</code> or <code>pro</code>) and expire automatically after <strong>30 days</strong>.
            </li>
            <li>
              <strong>Data Returned to Your AI Client:</strong> To answer your request, our MCP server returns the relevant structured response (such as matching verified professionals, your booking statuses, assigned technician contact number on active bookings, appliance warranty summaries, temporary signed document URLs, or assigned pro leads) directly to your AI client session.
            </li>
            <li>
              <strong>Third-Party AI Platform Policies:</strong> Once Carpenterwala returns tool output to your AI assistant (for example, OpenAI ChatGPT or Anthropic Claude), that platform&apos;s own privacy policy, security controls, and conversation retention settings govern how the conversation transcript is stored or displayed in your AI client. Carpenterwala does not have access to your broader chat history outside the explicit tool calls sent to our server.
            </li>
            <li>
              <strong>No Unsolicited Actions:</strong> Carpenterwala MCP tools include behavioral annotations (read-only vs. write vs. destructive) so AI assistants prompt you before creating bookings, cancelling appointments, or permanently deleting warranty records.
            </li>
          </ul>
        </section>

        {/* 4. Digital Warranty Locker & AI OCR Document Processing */}
        <section id="warranty-ocr" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>4. Digital Warranty Locker &amp; AI OCR Document Processing</h2>
          <p style={{ marginBottom: "1rem" }}>
            Customers can back up appliance receipts, tax invoices, and warranty cards through our website or via our MCP tools (<code>get_warranty_upload_ticket</code>, <code>ocr_warranty_document</code>, <code>register_warranty</code>):
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <li>
              <strong>Private Isolated Storage:</strong> Uploaded warranty documents (JPEG, PNG, WebP, or PDF up to 2 MB) are stored in private cloud storage buckets restricted strictly to your authenticated customer account. They are accessed only via short-lived signed URLs and are <strong>never</strong> shared with service professionals, advertisers, or third parties.
            </li>
            <li>
              <strong>AI Vision OCR Processing (Google Gemini API):</strong> When you use our automatic receipt/invoice scanner on the website or invoke the <code>ocr_warranty_document</code> MCP tool, the uploaded document image is transmitted transiently to <strong>Google&apos;s Gemini Vision API</strong> solely to extract structured fields (appliance name, category, brand/model, serial number, purchase date, warranty duration, and retailer name) so you can review and edit them before saving.
            </li>
            <li>
              <strong>User Control &amp; Immediate Deletion:</strong> You can edit any extracted details or permanently delete any warranty record at any time via your customer portal or the <code>delete_warranty</code> MCP tool.
            </li>
          </ul>
        </section>

        {/* 5. How We Use & Share Information */}
        <section id="use-and-sharing" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>5. How We Use &amp; Share Information</h2>
          <p style={{ marginBottom: "1rem" }}>We use your information strictly to operate and improve the Service:</p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <li><strong>Marketplace Fulfillment &amp; Phone-First Coordination:</strong> When you book a repair or request a service callback, we share your name, phone number, locality, and repair task description with matched verified local professionals so they can call you and complete the work. Conversely, for active bookings (including reschedule, cancellation, or direct contact requests), we provide the assigned professional&apos;s direct phone number to the customer.</li>
            <li><strong>Public Reviews &amp; Directory Listings:</strong> Verified professional profiles (name, trade, locality, experience, aggregate rating, and verification badge) are publicly discoverable. Customer review author names are masked where applicable for privacy.</li>
            <li><strong>Zero Payment Card Storage:</strong> Because Carpenterwala operates on a <strong>0% commission direct peer-to-peer payment model</strong> (customers pay professionals directly via Cash, UPI, or bank transfer after work inspection), we do <strong>not</strong> collect or store credit/debit card numbers, bank account credentials, or UPI PINs.</li>
            <li><strong>Security, Rate Limiting &amp; Legal Compliance:</strong> To prevent spam, enforce sliding rate limits (such as max 60 MCP requests/hour per IP and max 5 pro onboarding attempts/24 hours per phone number), detect abuse, and comply with applicable Indian law.</li>
          </ul>
        </section>

        {/* 6. Third-Party Sub-Processors & Infrastructure */}
        <section id="subprocessors" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>6. Third-Party Sub-Processors &amp; Service Providers</h2>
          <p style={{ marginBottom: "1rem" }}>
            We rely on vetted infrastructure providers to deliver our website, APIs, and MCP server. Each sub-processor receives only the data necessary for its specific function:
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <li><strong>Supabase:</strong> Managed PostgreSQL database and private encrypted cloud object storage for accounts, bookings, warranty documents, and temporary KYC scans.</li>
            <li><strong>Resend:</strong> Transactional email delivery for 6-digit OAuth/login verification codes (OTP) and service lead notifications.</li>
            <li><strong>Google (Gemini API):</strong> Transient optical character recognition (OCR) extraction of appliance metadata when you scan a warranty card or invoice.</li>
            <li><strong>Vercel &amp; Cloudflare:</strong> Cloud application hosting, HTTPS/TLS encryption in transit, edge security, and IP-based abuse/DDoS protection.</li>
            <li><strong>QR Server (api.qrserver.com):</strong> Generates scannable QR code images from opaque technician onboarding verification URLs (no personal identity data is embedded in the QR URL).</li>
          </ul>
        </section>

        {/* 7. Pro KYC Verification Data & 90-Day Auto-Purge */}
        <section id="kyc-purge" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>7. Service Professional Verification Data &amp; 90-Day Auto-Purge Policy</h2>
          <p style={{ marginBottom: "1rem" }}>
            Carpenterwala takes stringent technical and organizational measures to prevent identity theft and protect the personal data of independent service professionals joining our directory:
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <li><strong>Temporary Digital Processing:</strong> Verification documents (such as Voter ID, Driving License, Aadhaar, PAN, and Police Verification / Character Certificates) uploaded by professionals are retained solely for validating identity and trustworthiness.</li>
            <li><strong>90-Day Auto-Purge:</strong> All digital copies of uploaded identification scans are strictly and permanently purged from our active databases and cloud storage within ninety (90) days of submission or upon successful account onboarding.</li>
            <li><strong>No Hard Copies:</strong> Carpenterwala never generates, prints, or maintains physical hard-copy archives of government identity documents.</li>
            <li><strong>Law Enforcement &amp; Sovereign Records Disclaimer:</strong> Carpenterwala is a digital intermediary and not an official repository of government records. We do not retain historical copies of police verification certificates or identity proofs for secondary inquiries. Inquiries regarding official police clearances or verification records must be directed to the respective State Police Department or issuing authority.</li>
          </ul>
        </section>

        {/* 8. Data Retention, Security & Revoking AI Access */}
        <section id="retention-security" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>8. Data Retention, Security &amp; Revoking AI Assistant Access</h2>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <li><strong>Encryption &amp; Access Controls:</strong> All traffic between browsers, AI clients, and Carpenterwala servers is encrypted via HTTPS/TLS. OAuth authorization codes and access tokens are cryptographically encrypted, and private storage buckets enforce scoped signed-URL access.</li>
            <li><strong>Retention Periods:</strong>
              <ul style={{ paddingLeft: "1.5rem", marginTop: "0.4rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <li><em>Rate-limiting logs (IP &amp; hashed phone):</em> Held transiently in server memory for up to <strong>24 hours</strong>.</li>
                <li><em>Pending pro onboarding sessions:</em> Expire after <strong>60 minutes</strong>; uploaded KYC scans auto-purge within <strong>90 days</strong>.</li>
                <li><em>OAuth 2.1 tokens:</em> Authorization codes expire in <strong>10 minutes</strong>; access tokens expire automatically after <strong>30 days</strong>.</li>
                <li><em>Customer warranty records &amp; bookings:</em> Retained while your account is active so you can reference past services and expiry alerts, until deleted by you or upon an account deletion request.</li>
              </ul>
            </li>
            <li><strong>How to Revoke AI Connector Access:</strong> You can disconnect Carpenterwala at any time inside your AI client&apos;s connected apps/plugins settings (e.g., ChatGPT Settings &rarr; Apps/Connectors or Claude Settings &rarr; Connectors), which immediately stops further API calls, or email <strong>contact@carpenterwala.com</strong> to request full account and token revocation.</li>
          </ul>
        </section>

        {/* 9. Your Privacy Rights */}
        <section id="rights" style={{ marginBottom: "3rem" }}>
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>9. Your Data Protection Rights (India DPDP Act &amp; Global Standards)</h2>
          <p style={{ marginBottom: "1rem" }}>
            In accordance with India&apos;s Digital Personal Data Protection (DPDP) Act, 2023 and applicable international privacy principles, you have the right to:
          </p>
          <ul style={{ paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <li><strong>Access &amp; Summary:</strong> Request confirmation and a copy of the personal data we hold about you.</li>
            <li><strong>Correction &amp; Update:</strong> Edit your appliance warranties, booking details, or profile information directly or by contacting us.</li>
            <li><strong>Erasure &amp; Deletion:</strong> Delete individual appliance warranties immediately via the portal or <code>delete_warranty</code> tool, or request complete deletion of your account and associated records. Verified deletion requests are completed within <strong>30 days</strong>.</li>
            <li><strong>Withdraw Consent:</strong> Disconnect OAuth AI integrations or opt out of optional communications at any time without affecting prior lawful processing.</li>
          </ul>
          <p style={{ marginTop: "1rem" }}>
            <strong>Children&apos;s Privacy:</strong> Our Service is intended for homeowners and independent trade professionals aged 18 and older. We do not knowingly collect personal data from children under 18.
          </p>
        </section>

        {/* 10. Contact & Grievance Officer */}
        <section id="contact">
          <h2 style={{ fontSize: "1.75rem", marginBottom: "1rem", color: "var(--primary)" }}>10. Privacy Contact &amp; Grievance Redressal</h2>
          <p style={{ marginBottom: "0.75rem" }}>
            If you have questions about this Privacy Policy, our AI / MCP plugin data practices, or wish to exercise your data access or deletion rights, please contact our Privacy &amp; Grievance Team:
          </p>
          <ul style={{ listStyle: "none", paddingLeft: 0, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <li><strong>Operator &amp; Grievance Officer:</strong> Sachidanand Singh (Carpenterwala)</li>
            <li><strong>Email:</strong> <a href="mailto:contact@carpenterwala.com" style={{ color: "var(--primary)", fontWeight: 600 }}>contact@carpenterwala.com</a></li>
            <li><strong>Website:</strong> <Link href="/contact" style={{ color: "var(--primary)", fontWeight: 600 }}>https://carpenterwala.com/contact</Link></li>
            <li><strong>Terms of Service:</strong> <Link href="/terms" style={{ color: "var(--primary)", fontWeight: 600 }}>https://carpenterwala.com/terms</Link></li>
            <li><strong>Jurisdiction:</strong> Bangalore, Karnataka, India</li>
          </ul>
        </section>
      </div>

      <div style={{ marginTop: "3rem", textAlign: "center" }}>
        <Link href="/" className="btn btn-secondary">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
