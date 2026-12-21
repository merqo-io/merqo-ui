// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./dropdown-menu";
import { Popover, PopoverContent } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

// Radix publishes the trigger-relative origin as a CSS variable; without it the
// zoom-in-95 entrance scales from the centre of the popup.
describe("popups grow from their trigger", () => {
  it("popover", () => {
    render(
      <Popover open>
        <PopoverContent>x</PopoverContent>
      </Popover>,
    );
    expect(document.querySelector("[data-slot='popover-content']")).toHaveClass(
      "origin-(--radix-popover-content-transform-origin)",
    );
  });

  it("dropdown menu and its submenu", () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>t</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>a</DropdownMenuItem>
          <DropdownMenuSub open>
            <DropdownMenuSubTrigger>s</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>b</DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(document.querySelector("[data-slot='dropdown-menu-content']")).toHaveClass(
      "origin-(--radix-dropdown-menu-content-transform-origin)",
    );
    expect(document.querySelector("[data-slot='dropdown-menu-sub-content']")).toHaveClass(
      "origin-(--radix-dropdown-menu-content-transform-origin)",
    );
  });

  it("select keeps its origin", () => {
    render(
      <Select open>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>,
    );
    expect(document.querySelector("[data-slot='select-content']")).toHaveClass(
      "origin-(--radix-select-content-transform-origin)",
    );
  });

  it("tooltip", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>t</TooltipTrigger>
          <TooltipContent>tip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(document.querySelector("[data-slot='tooltip-content']")).toHaveClass(
      "origin-(--radix-tooltip-content-transform-origin)",
    );
  });
});
