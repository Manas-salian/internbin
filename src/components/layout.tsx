import Link from "next/link";
import Image from "next/image";
import { UserNav } from "@/components/user-nav";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/60 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
          <Image
            src="/Utility_del_trashcan.webp"
            alt="Internbin Logo"
            width={28}
            height={28}
            className="rounded"
          />
          Internbin
        </Link>

        <nav className="flex items-center gap-3">
          <Link href="/report">
            <Button variant="ghost" size="sm">
              Report
            </Button>
          </Link>
          <UserNav />
          <ModeToggle />
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t">
      <div className="container mx-auto py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <Image
                src="/Utility_del_trashcan.webp"
                alt="Internbin Logo"
                width={24}
                height={24}
                className="rounded"
              />
              <p className="font-medium">Internbin</p>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Community-driven platform to identify and report suspicious internship offers.
            </p>
          </div>

          <div>
            <p className="font-medium mb-3 text-sm">Resources</p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/report" className="text-muted-foreground hover:text-foreground transition-colors">
                  Report a Scam
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-medium mb-3 text-sm">Legal</p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/disclaimer" className="text-muted-foreground hover:text-foreground transition-colors">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/dispute" className="text-muted-foreground hover:text-foreground transition-colors">
                  Submit a Dispute
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-10 pt-8">
          <p className="text-xs text-muted-foreground">
            Reports are community-submitted and not verified claims. This platform does not make accusations.
          </p>
          <p className="text-xs text-muted-foreground mt-4">
            © {new Date().getFullYear()} Internbin
          </p>
        </div>
      </div>
    </footer>
  );
}
