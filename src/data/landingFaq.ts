/** Landing page FAQ. Answers are plain text so the same copy feeds the FAQPage structured data. */
export interface LandingFaqItem {
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

/**
 * @param taxSentence How prices are taxed, from the live storefront config
 *   (e.g. "Prices include 19% VAT."), so the answer never contradicts the price tags.
 */
export function landingFaq(isDe: boolean, taxSentence: string): LandingFaqItem[] {
  if (isDe) {
    return [
      {
        question: 'Wie funktioniert die Abrechnung?',
        answer: `Services verlängern sich monatlich. Rechnungen erscheinen in Ihrem Dashboard und werden dort über Stripe bezahlt. ${taxSentence}`,
      },
      {
        question: 'Kann ich jederzeit kündigen?',
        answer:
          'Ja. Sie kündigen einen Service auf seiner Seite im Dashboard; er läuft bis zum Ende des bezahlten Zeitraums weiter. Bis dahin können Sie die Kündigung zurücknehmen.',
      },
      {
        question: 'Wo stehen die Server?',
        answer:
          'Apps und Gameserver laufen in Falkenstein, Deutschland. Dedizierte Server und Speichertarife zeigen ihren Standort direkt am Tarif.',
      },
      {
        question: 'Kann ich meine Daten mitnehmen und wechseln?',
        answer:
          'Ja. Jede OCD-App lässt sich als Standard-Docker-Compose-Bundle exportieren, Dateien holen Sie mit jedem SFTP-Client oder rsync vom Speicher, und dedizierte Server haben vollen Root-Zugriff.',
      },
      {
        question: 'Gibt es eine API?',
        answer:
          'Ja. Mit einem API-Schlüssel aus Ihrem Dashboard verwalten Sie Services über die REST-API, oder Sie verbinden einen KI-Assistenten über unseren MCP-Server.',
        link: { href: '/docs/mcp', label: 'API & MCP ansehen' },
      },
      {
        question: 'Gibt es einen Auftragsverarbeitungsvertrag (AVV)?',
        answer: 'Ja. Unser AVV ist öffentlich unter Rechtliches → Auftragsverarbeitung abrufbar.',
        link: { href: '/legal/dpa', label: 'AVV lesen' },
      },
    ];
  }
  return [
    {
      question: 'How does billing work?',
      answer: `Services renew monthly. Invoices show up in your dashboard, where you pay them through Stripe. ${taxSentence}`,
    },
    {
      question: 'Can I cancel anytime?',
      answer:
        'Yes. Cancel a service from its page in the dashboard and it keeps running until the end of the period you’ve paid for. You can undo the cancellation until then.',
    },
    {
      question: 'Where are the servers?',
      answer:
        'Apps and game servers run in Falkenstein, Germany. Dedicated servers and storage plans show their location on each plan.',
    },
    {
      question: 'Can I take my data and leave?',
      answer:
        'Yes. Export any OCD app as a standard Docker Compose bundle, copy your files off storage with any SFTP client or rsync, and dedicated servers come with full root access.',
    },
    {
      question: 'Is there an API?',
      answer:
        'Yes. Create an API key in your dashboard to manage services through the REST API, or connect an AI assistant through our MCP server.',
      link: { href: '/docs/mcp', label: 'See API & MCP' },
    },
    {
      question: 'Do you offer a data processing agreement (DPA)?',
      answer: 'Yes. Our DPA is published under Legal → Data Processing.',
      link: { href: '/legal/dpa', label: 'Read the DPA' },
    },
  ];
}
