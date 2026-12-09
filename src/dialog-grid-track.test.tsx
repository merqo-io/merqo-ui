import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AlertDialog, AlertDialogContent } from "./ui/alert-dialog";
import { Dialog, DialogContent } from "./ui/dialog";

describe("dialog content grid track", () => {
  it("DialogContent defaults to a single minmax(0,1fr) column", () => {
    render(
      <Dialog open>
        <DialogContent data-testid="c">x</DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("c").className).toContain(
      "grid-cols-[minmax(0,1fr)]",
    );
  });

  it("DialogContent lets a consumer grid-cols override the default", () => {
    render(
      <Dialog open>
        <DialogContent data-testid="c" className="grid-cols-2">
          x
        </DialogContent>
      </Dialog>,
    );
    const cls = screen.getByTestId("c").className;
    expect(cls).toContain("grid-cols-2");
    expect(cls).not.toContain("minmax(0,1fr)");
  });

  it("AlertDialogContent defaults to a single minmax(0,1fr) column", () => {
    render(
      <AlertDialog open>
        <AlertDialogContent data-testid="c">x</AlertDialogContent>
      </AlertDialog>,
    );
    expect(screen.getByTestId("c").className).toContain(
      "grid-cols-[minmax(0,1fr)]",
    );
  });

  it("AlertDialogContent lets a consumer grid-cols override the default", () => {
    render(
      <AlertDialog open>
        <AlertDialogContent data-testid="c" className="grid-cols-2">
          x
        </AlertDialogContent>
      </AlertDialog>,
    );
    const cls = screen.getByTestId("c").className;
    expect(cls).toContain("grid-cols-2");
    expect(cls).not.toContain("minmax(0,1fr)");
  });
});
