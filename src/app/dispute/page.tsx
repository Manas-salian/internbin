export default function DisputePage() {
  return (
    <div className="container max-w-xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-semibold mb-2">Submit a dispute</h1>
      <p className="text-sm text-muted-foreground mb-8">
        If you believe a report is inaccurate or unfair, you can submit a dispute for review.
      </p>

      <div className="p-4 border rounded-lg bg-muted/30 mb-8">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Important:</span> We take disputes seriously 
          and review each case manually. False or misleading requests may result in restrictions.
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <h2 className="text-sm font-medium mb-3">To submit a dispute, email us with:</h2>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground">
            <li>Your name and organization</li>
            <li>The case ID or company name</li>
            <li>Why you believe the report is inaccurate</li>
            <li>Any supporting documentation</li>
            <li>Your contact information</li>
          </ul>
        </div>

        <div className="p-4 bg-muted/50 rounded-lg">
          <p className="text-sm font-medium mb-1">Email</p>
          <a href="mailto:disputes@internbin.com" className="text-primary hover:underline">
            disputes@internbin.com
          </a>
        </div>

        <p className="text-xs text-muted-foreground">
          We aim to respond within 5 business days. Being listed on Internbin reflects 
          community-submitted reports, not accusations.
        </p>
      </div>
    </div>
  );
}
