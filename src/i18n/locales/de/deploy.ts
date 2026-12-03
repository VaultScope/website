import type { Translations } from '../en';

export const deploy: Translations['deploy'] = {
  title: 'One-Click Deploy (OCD) — VaultScope',
  metaDescription:
    'VaultScope One-Click Deploy (OCD) – Anwendungen auf verwalteter Infrastruktur und eigenen Servern deployen, verwalten und migrieren – ohne Vendor-Lock-in.',
  eyebrow: 'ONE-CLICK DEPLOY (OCD)',
  heroTitle: 'Gebaut, um mit dir zu wachsen.',
  heroDescription:
    'Deploye, verwalte und migriere Anwendungen über verwaltete Infrastruktur und deine eigenen Server — ohne Vendor-Lock-in.',
  hero: {
    eyebrow: 'VaultScope One-Click Deploy',
    title: 'Gebaut, um mit dir zu wachsen.',
    subtitle:
      'Deploye, verwalte und migriere Anwendungen über verwaltete Infrastruktur und deine eigenen Server — ohne Vendor-Lock-in.',
    primaryCta: 'Anwendungen entdecken',
    secondaryCta: 'Jetzt starten',
    artworks: {
      containers: 'Isolierte Container-Infrastrukturarchitektur',
      volumes: 'Persistente Enterprise-HDD-Speichervolumes',
      network: 'Privates Netzwerk-Mesh und automatisches TLS-Routing',
      migration: 'Host-übergreifende Infrastruktur-Migrationsbrücke',
    },
    // Preserved legacy keys for compatibility with existing sub-components
    headlineLine1: 'Gebaut, um mit',
    headlineLine2: 'dir zu wachsen.',
    exploreCta: 'Anwendungen entdecken',
    getStartedCta: 'Jetzt starten',
    tabs: {
      apps: 'Apps',
      groups: 'Gruppen',
      migrate: 'Migrieren',
    },
    sidebar: {
      infrastructure: 'Infrastruktur',
      applicationGroups: 'Anwendungsgruppen',
      providersOnline: '2 Provider online',
      runningCount: '5 aktiv',
    },
    appsView: {
      title: 'Aktive Container-Flotte',
      subtitle: '5 gesunde Container auf Managed Cloud und verbundenen Servern',
      migrateStack: 'Stack migrieren',
    },
    groupsView: {
      title: 'Gruppe: prod-cloud-stack',
      subtitle: 'Gemeinsames isoliertes Bridge-Netzwerk vs_ocd_prod',
      nvmeVolume: '18,4 GB Enterprise HDD',
      sharedSecrets: 'Geteilte Secrets',
      sharedSecretsDesc: 'Verschlüsselte Umgebungsvariablen',
      automatedTls: 'Automatisches TLS',
      automatedTlsDesc: 'Caddy- & Traefik-Ingress',
      persistentVolumes: 'Persistente Volumes',
      persistentVolumesDesc: 'Portierbare Snapshots inklusive',
      composeComment: '# Portierbare docker-compose.yml',
    },
    migrateView: {
      title: 'Universelle Provider-Migration',
      subtitle: 'Übertrage Container, Umgebungsvariablen und Volumes auf jeden Linux-Host',
      source: 'Quelle',
      sourceName: 'VaultScope Managed',
      destination: 'Ziel',
      destinationName: 'Externer BYO-VPS',
      description:
        'Exportiere ein portierbares Compose-Paket mit Ein-Befehl-Restore-Skript oder übertrage verschlüsselte Volume-Archive direkt per SSH auf deinen eigenen VPS.',
    },
    footerLabel: 'Managed Cloud & Externer VPS',
  },
  workflow: {
    eyebrow: 'Plattform-Workflow',
    title: 'Deployen, verwalten und migrieren in einem System.',
    subtitle:
      'Vom ersten Start über den laufenden Betrieb bis zum freien Anbieterwechsel — auf Basis standardisierter Container-Primitive.',
    tabListLabel: 'OCD Plattform-Workflow-Phasen',
    tabs: {
      deploy: 'Deploy',
      manage: 'Verwalten',
      migrate: 'Migrieren',
    },
    deploy: {
      title: 'Produktive Container in Sekunden starten.',
      description:
        'Wähle aus kuratierten Open-Source-Vorlagen oder importiere deine eigene docker-compose.yml. Starte auf verwalteten EU-Nodes oder verbinde deinen eigenen Linux-Server per SSH.',
      highlights: [
        'Rootless OCI-Container-Isolation mit klaren Ressourcen-Grenzen',
        'Automatische Let’s Encrypt TLS-Zertifikate für Subdomains und eigene Domains',
        'Volle Docker-Compose-Kompatibilität ohne proprietäre Bindung',
      ],
      configTitle: 'Bereitstellungs-Vorschau',
      providerLabel: 'Ziel-Infrastruktur',
      providers: {
        managed: 'VaultScope Managed (FSN1)',
        byo: 'Externer BYO-VPS (SSH)',
        hybrid: 'Hybride Multi-Host-Gruppe',
      },
      isolationLabel: 'Rootless Container-Isolation',
      isolationDesc: 'Unprivilegierte User-Namespace-Sandbox',
      autoTlsLabel: 'Automatisches Edge-TLS',
      autoTlsDesc: 'Verwalteter HTTPS-Ingress über Caddy / Traefik',
      computeLabel: 'Rechenleistung',
      vcpuUnit: 'vCPU',
      ramUnit: 'GB RAM',
      nvmeUnit: 'GB Speicher',
      manifestLabel: 'Bereitstellungsprofil',
      isolationActive: 'rootless',
      isolationStandard: 'standard',
      tlsAutomatic: 'https-auto',
      tlsInternal: 'internes-netz',
      launchCta: 'Konfiguration starten',
      browseCatalogCta: 'App-Katalog ansehen',
    },
    manage: {
      title: 'Zentraler Betrieb über alle Hosts hinweg.',
      description:
        'Bündele zusammengehörige Dienste in Anwendungsgruppen mit privaten Bridge-Netzwerken, verschlüsselten Umgebungsvariablen und persistenten Enterprise-HDD-Volumes — in einer ruhigen Oberfläche.',
      subTabs: {
        containers: 'Container',
        groups: 'Gruppen & Secrets',
      },
      chromePath: 'vaultscope.de/dashboard/odp',
      hostsLabel: 'Hosts',
      groupsLabel: 'Gruppen',
      providersOnline: '2 Hosts online',
      runningCount: '5 aktiv',
      runningTitle: 'Aktive Container',
      runningSubtitle: 'Verwaltete EU-Nodes und verbundene externe Server',
      migrateAction: 'Stack migrieren',
      groupsTitle: 'Gruppe: prod-cloud-stack',
      groupsSubtitle: 'Privates Bridge-Netzwerk vs_ocd_prod · 3 verbundene Dienste',
      nvmeVolume: '18,4 GB Enterprise HDD',
      sharedSecrets: 'Verschlüsselte Secrets',
      sharedSecretsDesc: 'Abgegrenzte Umgebungsvariablen zur Laufzeit injiziert',
      automatedTls: 'Automatisches TLS',
      automatedTlsDesc: 'Vollautomatische HTTPS-Zertifikate & Erneuerungen',
      persistentVolumes: 'Persistente Volumes',
      persistentVolumesDesc: 'Strukturierter Enterprise-HDD-Speicher bereit für Snapshots',
      composeComment: '# Portierbare docker-compose.yml',
      footerLabel: 'Einheitliche Control Plane',
    },
    migrate: {
      title: 'Portierbare Infrastruktur ohne Vendor-Lock-in.',
      description:
        'Deine Anwendungen sind nie in einer proprietären Laufzeit gefangen. Exportiere ein sauberes Docker-Compose-Archiv inklusive Restore-Skript oder übertrage verschlüsselte Volumes direkt auf deinen eigenen Linux-VPS.',
      steps: [
        {
          label: 'Quelle',
          title: 'VaultScope Managed (FSN1)',
          detail: 'Laufende Container, Compose-Definition und persistente Volumes',
        },
        {
          label: 'Transfer',
          title: 'Verschlüsseltes portierbares Paket',
          detail: 'Signierte docker-compose.yml, Secrets-Vorlage und Volume-Stream per SSH',
        },
        {
          label: 'Ziel',
          title: 'Dein eigener Linux-VPS',
          detail: 'Unabhängiger Weiterbetrieb auf jedem Standard-Docker-Host ohne Plattformbindung',
        },
      ],
      commandLabel: 'Portierbare Export-Vorschau',
      artworkAlt: 'Zwei Infrastruktur-Plattformen verbunden durch eine verschlüsselte Migrationsbrücke',
      cta: 'Control Plane öffnen',
    },
  },
  capabilities: {
    eyebrow: 'Infrastruktur-Architektur',
    title: 'Auf klaren, standardisierten Fundamenten gebaut.',
    subtitle:
      'Jede Bereitstellung nutzt transparente Linux- und OCI-Standards für verlässlichen Betrieb, Sicherheit und langfristige Wartbarkeit.',
    items: [
      {
        id: 'containers',
        title: 'Rootless Container-Isolation',
        desc: 'Dienste laufen in isolierten OCI-Containern mit klaren CPU-, RAM- und Speichergrenzen — aus geprüften Upstream-Images oder deiner eigenen Compose-Datei.',
      },
      {
        id: 'network',
        title: 'Privates Netzwerk & Edge-TLS',
        desc: 'Anwendungsgruppen kommunizieren über isolierte private Bridge-Netzwerke, während Edge-Proxys HTTPS-Zertifikate und eigene Domains automatisch verwalten.',
      },
      {
        id: 'volumes',
        title: 'Persistenter Enterprise-HDD-Speicher',
        desc: 'Datenbanken und zustandsbehaftete Dienste speichern dauerhaft auf dedizierten Enterprise-HDD-Volumes — sauber strukturiert für Backups, Wiederherstellung und Migration.',
      },
      {
        id: 'portability',
        title: 'Echte Portabilität & Kontrolle',
        desc: 'Starte in Sekunden auf verwalteten europäischen Nodes und verschiebe komplette Stacks auf eigene Server, sobald sich deine Anforderungen ändern.',
      },
    ],
  },
  appDirectory: {
    eyebrow: 'Anwendungskatalog',
    title: 'Open-Source-Katalog oder eigene Compose-Datei.',
    subtitleSuffix:
      'kuratierte Open-Source-Vorlagen bereit zum Start — oder importiere deine eigene docker-compose.yml.',
    searchPlaceholder: 'Anwendung suchen…',
    categoryAriaLabel: 'Anwendungskategorie filtern',
    allCategories: 'Alle Kategorien',
    customCompose: 'Eigene Compose',
    openSourceFallback: 'Open Source',
    sourceLink: 'Quellcode',
    toVps: 'Auf VPS',
    toVpsLockedTitle: 'VPS-Direktmigration ist derzeit gesperrt',
    deploy: 'Starten',
    byoOnly: 'Nur BYO-VPS Export',
    commercialLicenseBadge: 'Kommerzielle Lizenz durch VaultScope',
    licenseNotice:
      'Alle Anwendungsnamen gehören ihren jeweiligen Upstream-Autoren. Für AGPLv3-Software ist der unveränderte Upstream-Quellcode direkt verlinkt. Nodvard Deck steht unter PolyForm-Noncommercial-1.0.0; VaultScope verfügt über eine spezielle kommerzielle Lizenzvereinbarung mit den Entwicklern für geschäftliche und private Kunden.',
    suggestApp: 'Open-Source-App vorschlagen →',
  },
  plans: {
    eyebrow: 'Hosting-Tarife',
    title: 'Planbare verwaltete Hosting-Tarife.',
    subtitle:
      'Transparente Monatspreise auf europäischen Enterprise-HDD-Nodes. Jeder Tarif beinhaltet automatisches TLS und eine kostenlose VaultScope-Subdomain.',
    loading: 'Katalog wird geladen…',
    productLabel: 'One-Click Deploy (ODP)',
    freeSubdomain: 'Inklusive 1 kostenloser VaultScope-Subdomain',
    netPerMonth: 'netto / Mo.',
    deploy: 'Bereitstellen',
    emptyTitle: 'Aktuell sind keine ODP-Tarife im Katalog aktiv',
    emptyDesc:
      'Kontaktieren Sie uns oder senden Sie App-Vorschläge an opensource@vaultscope.de.',
    domainAddonEyebrow: 'Optionales Account-Add-On',
    domainAddonTitle: 'Eigene Domains & 5 zusätzliche Subdomains',
    domainAddonDesc:
      'Schaltet unbegrenzte DNS-verifizierte eigene Domains sowie 5 zusätzliche *.vaultscope.dev Subdomains für das gesamte Konto frei — einmalig pro Account statt pro Dienst.',
    domainAddonPricePeriod: 'pro Monat · pro Account',
  },
  submission: {
    title: 'Eigene App oder Egg für OCD vorschlagen',
    descPrefix: 'Schreiben Sie uns für neue Open-Source-Images oder Pelican-Eggs an ',
  },
  // Legacy keys preserved for untouched auxiliary routes (/glass-lab, etc.)
  brandLogo: {
    ariaLabel: 'VaultScope One-Click Deploy Emblem',
    caption: 'Entwickelt in Deutschland · Gebaut für portierbare Self-Hosted-Infrastruktur',
  },
  refractedHeadline: {
    word: 'VAULTSCOPE',
    caption: 'Eine Control Plane für Managed Cloud und deine eigenen Server.',
  },
  fluidCore: {
    ariaLabel: 'OCD Phasen',
    initializing: 'Initialisiere…',
    phases: {
      deploy: 'Deploy',
      manage: 'Verwalten',
      migrate: 'Migrieren',
    },
    stages: {
      deploy: {
        line1: 'Deploye alles.',
        line2: 'Überall.',
        body: 'Starte kuratierte Open-Source-Apps oder deine eigene Docker-Compose-Konfiguration — auf unserer Cloud oder deinen eigenen Servern.',
      },
      manage: {
        line1: 'Alles vernetzt.',
        line2: 'Eine Control Plane.',
        body: 'Container, private Netzwerke, persistente Volumes und verschlüsselte Secrets — zusammengeführt in einer ruhigen Oberfläche.',
      },
      migrate: {
        line1: 'Deine Infrastruktur.',
        line2: 'Deine Wahl.',
        body: 'Verschiebe laufende Anwendungen samt Konfiguration und persistenten Volumes frei zwischen Anbietern — ohne Vendor-Lock-in.',
      },
    },
    regions: {
      core: {
        title: 'OCD Control Plane',
        summary: 'Kompiliert, isoliert und betreibt Anwendungen auf Managed Cloud oder eigenen Servern.',
      },
      containers: {
        title: 'Anwendungs-Container',
        summary: 'Rootless-Container aus dem kuratierten Katalog oder deiner eigenen Compose-Datei.',
      },
      network: {
        title: 'Privates Netzwerk & TLS',
        summary: 'Isolierte interne Bridge-Netzwerke kombiniert mit automatischem HTTPS-Ingress.',
      },
      storage: {
        title: 'Persistente Volumes',
        summary: 'Dauerhafter Enterprise-HDD-Speicher für Datenbanken und Anwendungsdaten — jederzeit portierbar.',
      },
      secrets: {
        title: 'Gruppen & Secrets',
        summary: 'Zusammengehörige Dienste teilen ein privates Netzwerk und verschlüsselte Konfiguration.',
      },
      source: {
        title: 'Quell-Infrastruktur',
        summary: 'Der laufende Zustand und persistente Volumes werden sauber für den Transfer vorbereitet.',
      },
      bridge: {
        title: 'Verschlüsselter Transfer',
        summary: 'Anwendung, Konfiguration und Daten wechseln direkt und verlustfrei zwischen Hosts.',
      },
      destination: {
        title: 'Ziel-Infrastruktur',
        summary: 'Deine Anwendung läuft vollständig unabhängig auf dem gewählten Zielsystem weiter.',
      },
    },
  },
  bubbleControls: {
    title: 'Forme deine Laufzeitumgebung.',
    subtitle: 'Stimme Ziel-Topologie, Isolationsmodus und Rechenleistung vor der Bereitstellung exakt ab.',
    providerLabel: 'Ziel-Infrastruktur',
    providers: {
      managed: 'VaultScope Managed (FSN1)',
      byo: 'Externer BYO-VPS (SSH)',
      hybrid: 'Hybride Multi-Host-Gruppe',
    },
    isolationLabel: 'Rootless Container-Isolation',
    autoTlsLabel: 'Automatisches Edge-TLS-Ingress',
    scaleLabel: 'Rechenleistung',
    vcpuUnit: 'vCPU',
    ramUnit: 'GB RAM',
    nvmeUnit: 'GB Speicher',
    deployAction: 'Konfiguration starten',
    inspectAction: 'Katalog ansehen',
    activeTopology: 'Aktive Topologie',
    isolationEnabled: 'Rootless-Sandbox aktiv',
    isolationStandard: 'Standard-Namespace',
    tlsEnabled: 'Let’s Encrypt TLS automatisch',
    tlsInternal: 'Nur internes Bridge-Netz',
  },
  library: {
    title: 'Von Grund auf durchdacht.',
    subtitle: 'Entdecke die vier Kernbausteine jeder OCD-Bereitstellung.',
    hoverHint: 'Ansehen',
    items: [
      {
        id: 'containers',
        title: 'Rootless Container',
        subtitle: 'Isolierte OCI-Ausführung',
        caption: 'Jeder Dienst startet in einer dedizierten Rootless-Container-Laufzeit mit sauberer Ressourcenisolation.',
        alt: 'Isolierte Container-Architektur',
      },
      {
        id: 'network',
        title: 'Privates Mesh & Edge-TLS',
        subtitle: 'HTTPS-Ingress ohne Einrichtung',
        caption: 'Dienste kommunizieren über isolierte private Bridge-Netzwerke mit automatischen TLS-Zertifikaten.',
        alt: 'Privates Netzwerk-Mesh und TLS-Routing',
      },
      {
        id: 'volumes',
        title: 'Dauerhafte Speicher-Volumes',
        subtitle: 'Portierbarer persistenter Speicher',
        caption: 'Datenbanken und Anwendungsdaten liegen auf dedizierten Enterprise-HDD-Volumes für einfache Portierbarkeit.',
        alt: 'Persistente Enterprise-HDD-Speichervolumes',
      },
      {
        id: 'migration',
        title: 'Migration ohne Lock-in',
        subtitle: 'Frei zwischen Hosts wechseln',
        caption: 'Exportiere portierbare Docker-Compose-Pakete oder streame verschlüsselte Volumes direkt auf deinen eigenen VPS.',
        alt: 'Host-übergreifende Infrastruktur-Migrationsbrücke',
      },
    ],
  },
  depthTransition: {
    title: 'Gebaut, um mit\ndir zu wachsen.',
    subtitle: 'Starte in Sekunden auf verwalteten EU-Nodes, verbinde externe Server oder migriere komplette Anwendungsgruppen ohne ein Manifest neu zu schreiben.',
    primaryButton: 'App-Katalog entdecken',
    secondaryButton: 'Tarife ansehen',
  },
  fluidTyping: {
    ariaLabel: 'VaultScope OCD Infrastruktur-Leitbild',
    lines: ['Infrastruktur ohne Grenzen.', 'Deployen. Verwalten. Migrieren.'],
  },
  glassLab: {
    eyebrow: 'Optische Materialbewertung · @glass-sdk/liquid-glass@~0.0.2',
    title: 'Liquid Glass & Filament-Werkbank',
    subtitlePrefix: 'Live-WGSL-Brechungskarten über explizitem ',
    subtitleSuffix:
      ', interaktive Druck-Elastizität, progressiver Kantenblur und mehrschichtige violette & cyanfarbene Lichtleiter.',
    presetsAriaLabel: 'Optische Material-Presets',
    actionsAriaLabel: 'Glas-Aktionen',
    optionsAriaLabel: 'Optische Optionen',
    tabClear: 'Klares Glas',
    tabRegular: 'Mattiertes Glas',
    tabFilaments: 'Eingebettete Filamente',
    refractClear: 'Klar brechen',
    filamentsButton: 'Filamente',
    refraction60: 'Brechung: 60px (Standard)',
    refraction32: 'Brechung: 32px (Dezent)',
    hideFilaments: 'Interne Filamente ausblenden',
    showFilaments: 'Interne Filamente einblenden',
    slabBadgePrefix: 'KLAR · ',
    slabBadgeSuffix: 'PX BRECHUNG',
    slabTitle: 'Kristall-Optikplatte',
    slabDesc:
      'Kristallklare Transparenz, optische Live-Brechung über das violett-cyanfarbene Raster, elastische Interaktion und schwebende Lichtleiter.',
    inspectorBadge: 'REGULÄRES OPTISCHES GLAS',
    inspectorTitle: 'Control-Plane-Inspektor',
    inspectorDesc:
      'Ausgewogene σ 7,33 optische Streuung für maximale Lesbarkeit über dichten Telemetrie-Tabellen und Live-WebGL-Szenen.',
    controlsBadge: 'GETÖNT · #7C3AED',
    engineWebGpu: 'WEBGPU LIVE',
    engineCss: 'OPTICAL CSS',
    controlsTitle: 'Optische Live-Steuerung',
    modeLabel: 'Modus',
    engineLabel: 'Engine',
    readyStatus: 'Bereit',
    activeStatus: 'Aktiv',
    internalFilaments: 'Interne Filamente',
    refractionDisplacement: 'Brechungsversatz',
    fallbackNotice: 'Fallback aktiv (Browser ohne WebGPU-Adapter).',
  },
  howItWorks: {
    eyebrow: 'So funktioniert es',
    steps: [
      {
        step: '01',
        title: 'Dienst auswählen',
        desc: 'Wählen Sie die gewünschte Anwendung aus unserem Katalog. Jeder Eintrag nutzt ein geprüftes Container-Image mit durchdachter Grundkonfiguration.',
      },
      {
        step: '02',
        title: 'Parameter festlegen',
        desc: 'Bestimmen Sie Instanzname, Standort und Ressourcen-Größe – und starten Sie die Bereitstellung mit einem Klick. Den Rest übernimmt unsere Plattform.',
      },
      {
        step: '03',
        title: 'Sofort einsatzbereit',
        desc: 'Ihr Dienst wird innerhalb weniger Sekunden auf unserer Infrastruktur gestartet. Zugangsdaten und Verbindungsdetails stehen unmittelbar bereit.',
      },
    ],
  },
  pillars: {
    eyebrow: 'Ihre Vorteile',
    title: 'Komplett vorbereitet.',
    subtitle: 'Kein Konfigurationsaufwand.',
    items: [
      {
        title: 'Bereitstellung in Sekunden',
        desc: 'Keine langen Installationsprozesse: Dank optimierter Images ist Ihr Dienst sofort erreichbar.',
      },
      {
        title: 'Geprüfte Images',
        desc: 'Jede Vorlage im Katalog basiert auf einem sauber paketierten, produktionsreifen Image ohne manuelle Paketpflege.',
      },
      {
        title: 'Durchdachte Standards',
        desc: 'Sinnvolle Standardwerte für Sicherheit und Stabilität – Sie passen nur das an, was für Ihr Projekt relevant ist.',
      },
      {
        title: 'Verwaltete Infrastruktur',
        desc: 'Serverbetrieb, Netzwerk und Sicherheitsupdates übernehmen wir im Hintergrund, während Sie sich auf Ihre Anwendung konzentrieren.',
      },
    ],
  },
  catalogue: {
    eyebrow: 'Hosting-Tarife',
    title: 'Planbare verwaltete Hosting-Tarife.',
    description:
      'Transparente Monatspreise auf europäischen Enterprise-HDD-Nodes. Jeder Tarif beinhaltet automatisches TLS und eine kostenlose VaultScope-Subdomain.',
  },
  waitlist: {
    title: 'Als Erste informiert werden.',
    description:
      'One-Click Deploy befindet sich aktuell in Vorbereitung. Hinterlassen Sie Ihre E-Mail-Adresse, um benachrichtigt zu werden, sobald der Katalog freigeschaltet wird.',
  },
};
