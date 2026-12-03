import React from 'react';

export const SystemDataFlowDiagram: React.FC = () => {
  return (
    <figure className="w-full border border-[var(--line)] bg-[var(--bg-secondary)] p-6 sm:p-10 overflow-x-auto not-prose">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 960 475"
        className="w-full h-auto min-w-[680px]"
        role="img"
        aria-label="VaultScope System Communication and Data Flow Diagram"
      >
        <defs>
          <marker
            id="vs-arrow-accent"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--accent)" />
          </marker>
          <marker
            id="vs-arrow-line"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--fg-faint)" />
          </marker>
        </defs>

        {/* Top Row: Storefront & CAMOS */}
        <rect
          x="60"
          y="20"
          width="350"
          height="86"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line-strong)"
          strokeWidth="1"
        />
        <text
          x="82"
          y="44"
          fill="var(--fg-faint)"
          fontFamily="var(--font-mono)"
          fontSize="10"
          fontWeight="500"
        >
          STOREFRONT · REACT 19 / VITE 8
        </text>
        <text
          x="82"
          y="66"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13.5"
          fontWeight="600"
        >
          VaultScope Storefront (Customer Portal)
        </text>
        <text x="82" y="86" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="11">
          /api/storefront/* · Audience::Storefront · CSRF
        </text>

        <rect
          x="550"
          y="20"
          width="350"
          height="86"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line-strong)"
          strokeWidth="1"
        />
        <text
          x="572"
          y="44"
          fill="var(--fg-faint)"
          fontFamily="var(--font-mono)"
          fontSize="10"
          fontWeight="500"
        >
          CAMOS · REACT 19 / VITE 8
        </text>
        <text
          x="572"
          y="66"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13.5"
          fontWeight="600"
        >
          CAMOS Admin Control Plane
        </text>
        <text x="572" y="86" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="11">
          /api/admin/* · Audience::Admin · RBAC Roles
        </text>

        {/* Connectors to VAMOS */}
        <path
          d="M 235 106 L 235 138 L 380 138 L 380 164"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1.25"
          markerEnd="url(#vs-arrow-line)"
        />
        <path
          d="M 725 106 L 725 138 L 580 138 L 580 164"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1.25"
          markerEnd="url(#vs-arrow-line)"
        />

        {/* Center Row: VAMOS Engine (Sole Restrained #8152F5 Accent Anchor) */}
        <rect
          x="190"
          y="168"
          width="580"
          height="108"
          rx="2"
          fill="var(--bg)"
          stroke="var(--accent)"
          strokeWidth="1.25"
        />
        <text
          x="214"
          y="194"
          fill="var(--accent-bright)"
          fontFamily="var(--font-mono)"
          fontSize="10"
          fontWeight="500"
        >
          VAMOS BACKEND ENGINE · RUST 2021 / AXUM 0.8 / TOKIO / SQLX
        </text>
        <text
          x="214"
          y="216"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="14.5"
          fontWeight="600"
        >
          VAMOS API Gateway, JobRunner &amp; BillingRunner (:3000)
        </text>
        <text x="214" y="238" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="11">
          • crates/api: Auth, Catalog, Orders, Domains, Pelican User Credential Sync
        </text>
        <text x="214" y="256" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="11">
          • crates/jobs &amp; connectors: Async Provisioning, Renewals, AES-256-GCM Secrets
        </text>

        {/* Connectors from VAMOS to Bottom Subsystems */}
        <path
          d="M 260 276 L 140 344"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 3"
          markerEnd="url(#vs-arrow-line)"
        />
        <path
          d="M 410 276 L 370 344"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.25"
          markerEnd="url(#vs-arrow-accent)"
        />
        <path
          d="M 550 276 L 595 344"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.25"
          markerEnd="url(#vs-arrow-accent)"
        />
        <path
          d="M 700 276 L 820 344"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 3"
          markerEnd="url(#vs-arrow-line)"
        />

        {/* Bottom Row: 4 Downstream Systems */}
        <rect
          x="24"
          y="350"
          width="216"
          height="102"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x="40" y="374" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10">
          PERSISTENCE &amp; CACHE
        </text>
        <text
          x="40"
          y="394"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13"
          fontWeight="600"
        >
          PostgreSQL 16 &amp; Redis 7
        </text>
        <text x="40" y="414" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="10.5">
          Migrations 0001..0049
        </text>
        <text x="40" y="432" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10.5">
          products · services · ocd_domains
        </text>

        <rect
          x="256"
          y="350"
          width="220"
          height="102"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x="272" y="374" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10">
          CONTAINER ENGINE
        </text>
        <text
          x="272"
          y="394"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13"
          fontWeight="600"
        >
          Pelican Panel &amp; Wings (:8080)
        </text>
        <text x="272" y="414" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="10.5">
          ocd.vaultscope.de · FSN1-Node-01
        </text>
        <text x="272" y="432" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10.5">
          31 Eggs · 76 Images · Ports 3000–8000
        </text>

        <rect
          x="492"
          y="350"
          width="220"
          height="102"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x="508" y="374" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10">
          DNS &amp; DOMAIN VERIFICATION
        </text>
        <text
          x="508"
          y="394"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13"
          fontWeight="600"
        >
          Cloudflare DNS v4 &amp; DoH
        </text>
        <text x="508" y="414" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="10.5">
          Auto-DNS: *.vaultscope.dev
        </text>
        <text x="508" y="432" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10.5">
          Custom Domain TXT + CNAME Verify
        </text>

        <rect
          x="728"
          y="350"
          width="208"
          height="102"
          rx="2"
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth="1"
        />
        <text x="744" y="374" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10">
          CLOUD STORAGE
        </text>
        <text
          x="744"
          y="394"
          fill="var(--fg)"
          fontFamily="var(--font-sans)"
          fontSize="13"
          fontWeight="600"
        >
          SFTPGo Storage Engine
        </text>
        <text x="744" y="414" fill="var(--fg-secondary)" fontFamily="var(--font-mono)" fontSize="10.5">
          sftp.vaultscope.de:2022
        </text>
        <text x="744" y="432" fill="var(--fg-faint)" fontFamily="var(--font-mono)" fontSize="10.5">
          Quotas · SSH Keys · WebClient
        </text>
      </svg>
    </figure>
  );
};
