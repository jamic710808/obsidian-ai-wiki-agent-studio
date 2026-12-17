import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MarkdownView, stripFrontmatter } from "./MarkdownView";

describe("MarkdownView", () => {
  it("removes source metadata frontmatter from the reader", () => {
    expect(stripFrontmatter("---\ntitle: Example\n---\n# Heading")).toBe("# Heading");
  });

  it("turns numbered citations into traceable controls", () => {
    const onCitation = vi.fn();
    render(<MarkdownView content="A supported conclusion [2]." onCitation={onCitation} />);
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(onCitation).toHaveBeenCalledWith(2);
  });

  it("sanitizes unsafe source markup", () => {
    const { container } = render(<MarkdownView content={'<script>alert("unsafe")</script>\n\nSafe text'} />);
    expect(container.querySelector("script")).not.toBeInTheDocument();
    expect(screen.getByText("Safe text")).toBeInTheDocument();
  });
});
