export default function DisclaimerPage() {
  return (
    <div className="container max-w-2xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-semibold mb-8">Disclaimer</h1>

      <div className="space-y-8 text-sm">
        <section>
          <h2 className="font-medium mb-3">Community-submitted information</h2>
          <p className="text-muted-foreground mb-3">
            Internbin is a community-driven platform that aggregates user-submitted reports 
            about potentially fraudulent internship offers.
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-muted-foreground">
            <li>Information has not been independently verified</li>
            <li>Reports do not constitute accusations or legal claims</li>
            <li>Content should be used for awareness purposes only</li>
            <li>Information may contain inaccuracies</li>
          </ul>
        </section>

        <section>
          <h2 className="font-medium mb-3">No legal advice</h2>
          <p className="text-muted-foreground">
            Content on Internbin does not constitute legal advice. If you believe you have been 
            a victim of fraud, contact local law enforcement or appropriate authorities.
          </p>
        </section>

        <section>
          <h2 className="font-medium mb-3">Confidence scores</h2>
          <p className="text-muted-foreground mb-3">
            The confidence score is a computed metric based on:
          </p>
          <ul className="list-disc list-inside space-y-1.5 text-muted-foreground">
            <li>Number of reports submitted</li>
            <li>Community validations</li>
            <li>Detection of common scam patterns</li>
          </ul>
          <p className="text-muted-foreground mt-3">
            This score is algorithmic and should not be interpreted as a definitive determination.
          </p>
        </section>

        <section>
          <h2 className="font-medium mb-3">Disputes</h2>
          <p className="text-muted-foreground">
            If you believe information about your organization has been incorrectly reported, 
            please use our dispute process. We review all legitimate disputes.
          </p>
        </section>

        <section>
          <h2 className="font-medium mb-3">Limitation of liability</h2>
          <p className="text-muted-foreground">
            Internbin shall not be held liable for any damages arising from the use of 
            information on this platform. Users should conduct their own due diligence.
          </p>
        </section>

        <p className="text-xs text-muted-foreground pt-4 border-t">
          Last updated: January 2026
        </p>
      </div>
    </div>
  );
}
