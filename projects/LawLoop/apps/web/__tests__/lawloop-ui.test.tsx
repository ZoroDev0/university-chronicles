import { render, screen, fireEvent } from "@testing-library/react";
import { ValidationStatusBadge } from "@/components/ui/badge";
import { HeroContractLens } from "@/components/marketing/HeroContractLens";
import { PublicNavbar } from "@/components/marketing/Navbar";

describe("LawLoop UI Components", () => {
  it("renders all six independent validation status badges clearly", () => {
    const { rerender } = render(<ValidationStatusBadge status="verified" />);
    expect(screen.getByText("Verified")).toBeInTheDocument();

    rerender(<ValidationStatusBadge status="partially_verified" />);
    expect(screen.getByText("Partially Verified")).toBeInTheDocument();

    rerender(<ValidationStatusBadge status="unsupported" />);
    expect(screen.getByText("Unsupported")).toBeInTheDocument();

    rerender(<ValidationStatusBadge status="citation_mismatch" />);
    expect(screen.getByText("Citation Mismatch")).toBeInTheDocument();

    rerender(<ValidationStatusBadge status="not_found" />);
    expect(screen.getByText("Not Found (Abstained)")).toBeInTheDocument();

    rerender(<ValidationStatusBadge status="human_review_required" />);
    expect(screen.getByText("Human Review Required")).toBeInTheDocument();
  });

  it("switches interactive HeroContractLens specimens across Verified, Escalated, and Abstained", async () => {
    render(<HeroContractLens />);
    expect(screen.getByText(/Section 4.2/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /02 Escalated/i }));
    expect(await screen.findByText(/CLAUSE 9.2 · PAGE 27/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /03 Abstained/i }));
    expect(await screen.findByText(/NO MATCHING CLAUSE/i)).toBeInTheDocument();
  });

  it("renders PublicNavbar with section links, theme toggle and the auth CTA", () => {
    render(<PublicNavbar />);
    expect(screen.getByText("LawLoop")).toBeInTheDocument();
    for (const label of ["Home", "How it works", "Evidence", "Workspace", "Security"]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByRole("button", { name: /switch to (dark|light) theme/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /sign in \/ register/i })).toHaveAttribute("href", "/login");
  });
});
