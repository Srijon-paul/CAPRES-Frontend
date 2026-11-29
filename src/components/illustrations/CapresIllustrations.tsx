interface IllustrationProps {
  className?: string;
}

/**
 * Editorial line-art illustration of an academic researcher working on a laptop
 * beside a structured repository tree and floating evaluation badge.
 */
export function HeroWorkspaceIllustration({ className = "w-full h-auto" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 520 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Academic researcher working with structured repository tree and review badge"
    >
      {/* Subtle architectural grid backdrop */}
      <circle
        cx="270"
        cy="205"
        r="155"
        fill="var(--bg-subtle)"
        stroke="var(--border-subtle)"
        strokeWidth="1.5"
        strokeDasharray="5 5"
      />

      {/* Desk surface */}
      <line
        x1="48"
        y1="336"
        x2="472"
        y2="336"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Structured Repository Tree Card (Right) */}
      <rect
        x="306"
        y="78"
        width="164"
        height="176"
        rx="14"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <line
        x1="306"
        y1="112"
        x2="470"
        y2="112"
        stroke="var(--border-subtle)"
        strokeWidth="1.5"
      />
      {/* Window dots */}
      <circle cx="324" cy="95" r="3.5" fill="var(--accent-primary)" />
      <circle cx="337" cy="95" r="3.5" fill="var(--border-subtle)" />
      <circle cx="350" cy="95" r="3.5" fill="var(--border-subtle)" />

      {/* Tree hierarchy lines */}
      <path
        d="M330 132V220M330 144H348M330 176H348M330 208H348"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Folder 1 */}
      <rect
        x="352"
        y="134"
        width="92"
        height="20"
        rx="5"
        fill="var(--bg-subtle)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="358" y="140" width="12" height="8" rx="2" fill="var(--accent-primary)" />
      <line x1="376" y1="144" x2="430" y2="144" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

      {/* Folder 2 */}
      <rect
        x="352"
        y="166"
        width="92"
        height="20"
        rx="5"
        fill="var(--bg-subtle)"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="358" y="172" width="12" height="8" rx="2" fill="currentColor" opacity="0.25" />
      <line x1="376" y1="176" x2="424" y2="176" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

      {/* File 3 */}
      <rect
        x="352"
        y="198"
        width="92"
        height="20"
        rx="5"
        fill="var(--accent-soft)"
        stroke="var(--accent-primary)"
        strokeWidth="1.5"
      />
      <line x1="364" y1="208" x2="428" y2="208" stroke="var(--accent-primary)" strokeWidth="1.75" strokeLinecap="round" />

      {/* Floating Review / Evaluated Badge (Top Left) */}
      <rect
        x="56"
        y="86"
        width="156"
        height="58"
        rx="12"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="84" cy="115" r="14" fill="var(--accent-primary)" />
      <path
        d="M78 115L82.5 119.5L91 111"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="108" y1="107" x2="188" y2="107" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <line x1="108" y1="122" x2="164" y2="122" stroke="var(--text-secondary)" strokeWidth="1.75" strokeLinecap="round" />

      {/* Connector arc from badge to workspace */}
      <path
        d="M212 115C244 115 256 142 256 168"
        stroke="var(--accent-primary)"
        strokeWidth="1.75"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Researcher Figure (Center-Left) */}
      {/* Chair back */}
      <path
        d="M116 226V336M116 254H152"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Head */}
      <circle
        cx="178"
        cy="176"
        r="24"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      {/* Hair / glasses editorial accent */}
      <path
        d="M156 171C160 156 176 150 192 156C198 159 201 165 201 171"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="174" cy="178" r="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="189" cy="178" r="5" stroke="currentColor" strokeWidth="1.6" />
      <line x1="179" y1="178" x2="184" y2="178" stroke="currentColor" strokeWidth="1.6" />

      {/* Torso */}
      <path
        d="M142 288C142 246 158 214 182 214C206 214 222 244 224 288H142Z"
        fill="var(--accent-soft)"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Collar accent */}
      <path
        d="M170 216L182 232L194 216"
        stroke="var(--accent-primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Arm reaching to laptop */}
      <path
        d="M196 244L236 286H268"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Laptop on Desk */}
      <path
        d="M242 288L258 228H348L332 288H242Z"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Laptop screen inner */}
      <path
        d="M255 278L267 238H335L323 278H255Z"
        fill="var(--bg-subtle)"
        stroke="var(--border-subtle)"
        strokeWidth="1.2"
      />
      {/* Code lines on laptop */}
      <line x1="274" y1="250" x2="318" y2="250" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
      <line x1="270" y1="260" x2="306" y2="260" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="266" y1="270" x2="298" y2="270" stroke="var(--text-secondary)" strokeWidth="1.75" strokeLinecap="round" />

      {/* Laptop base */}
      <path
        d="M222 292H352L346 300H228L222 292Z"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Coffee / Pen Cup */}
      <rect
        x="382"
        y="296"
        width="30"
        height="40"
        rx="4"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M412 306H418C422 306 424 309 424 313V319C424 323 422 326 418 326H412"
        stroke="currentColor"
        strokeWidth="2"
      />
      <line x1="390" y1="286" x2="394" y2="296" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" />
      <line x1="402" y1="284" x2="400" y2="296" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Editorial line-art illustration of a multi-tenant academic institution
 * connected to department nodes, repository folders, and an audit seal.
 */
export function ArchitectureOverviewIllustration({
  className = "w-full h-auto",
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Multi-tenant institution architecture connected to departments and repositories"
    >
      {/* Warm background frame */}
      <rect
        x="24"
        y="24"
        width="412"
        height="312"
        rx="24"
        fill="var(--bg-subtle)"
        stroke="var(--border-subtle)"
        strokeWidth="1.5"
      />

      {/* Institution Building (Top Center) */}
      <path
        d="M150 108L230 62L310 108H150Z"
        fill="var(--accent-soft)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="230" cy="88" r="6" fill="var(--accent-primary)" />
      <rect
        x="162"
        y="108"
        width="136"
        height="68"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Pillars */}
      <line x1="186" y1="116" x2="186" y2="168" stroke="currentColor" strokeWidth="2" />
      <line x1="215" y1="116" x2="215" y2="168" stroke="currentColor" strokeWidth="2" />
      <line x1="245" y1="116" x2="245" y2="168" stroke="currentColor" strokeWidth="2" />
      <line x1="274" y1="116" x2="274" y2="168" stroke="currentColor" strokeWidth="2" />
      <line x1="150" y1="176" x2="310" y2="176" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />

      {/* Tenant Isolation Connectors */}
      <path
        d="M230 176V214M112 214H348M112 214V238M230 214V238M348 214V238"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Node 1: Department */}
      <rect
        x="56"
        y="238"
        width="112"
        height="64"
        rx="12"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <rect x="70" y="252" width="22" height="16" rx="4" fill="var(--accent-soft)" stroke="var(--accent-primary)" strokeWidth="1.5" />
      <line x1="100" y1="257" x2="152" y2="257" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="70" y1="282" x2="146" y2="282" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" />

      {/* Node 2: Repository */}
      <rect
        x="174"
        y="238"
        width="112"
        height="64"
        rx="12"
        fill="var(--bg-surface)"
        stroke="var(--accent-primary)"
        strokeWidth="2"
      />
      <path
        d="M190 254H202L206 258H222V270H190V254Z"
        fill="var(--accent-primary)"
      />
      <line x1="230" y1="262" x2="270" y2="262" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="190" y1="284" x2="266" y2="284" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" />

      {/* Node 3: Audit Seal */}
      <rect
        x="292"
        y="238"
        width="112"
        height="64"
        rx="12"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="316" cy="264" r="10" fill="var(--accent-soft)" stroke="var(--accent-primary)" strokeWidth="1.75" />
      <path
        d="M312 264L315 267L321 261"
        stroke="var(--accent-primary)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="334" y1="260" x2="388" y2="260" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="306" y1="284" x2="384" y2="284" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Minimal open architectural folder illustration for empty tables and workspaces.
 */
export function EmptyStateIllustration({
  className = "w-28 h-24 mx-auto",
}: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Empty workspace folder illustration"
    >
      <circle cx="80" cy="60" r="46" fill="var(--bg-subtle)" />
      {/* Back folder flap */}
      <path
        d="M34 42C34 38.6863 36.6863 36 40 36H64L72 44H120C123.314 44 126 46.6863 126 50V86C126 89.3137 123.314 92 120 92H40C36.6863 92 34 89.3137 34 86V42Z"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Document peeking out */}
      <rect
        x="52"
        y="30"
        width="56"
        height="34"
        rx="5"
        fill="var(--accent-soft)"
        stroke="var(--accent-primary)"
        strokeWidth="1.75"
      />
      <line x1="62" y1="42" x2="98" y2="42" stroke="var(--accent-primary)" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="62" y1="51" x2="88" y2="51" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      {/* Front folder lip */}
      <path
        d="M30 58C30 55.7909 31.7909 54 34 54H126C128.209 54 130 55.7909 130 58L124 88C123.5 90.3 121.5 92 119 92H41C38.5 92 36.5 90.3 36 88L30 58Z"
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="80" cy="73" r="3.5" fill="var(--accent-primary)" />
    </svg>
  );
}
