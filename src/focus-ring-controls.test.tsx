import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChoiceTile } from "./choice-tile";
import { ColorPicker } from "./color-picker";
import { CustomerTelegramConnect } from "./customer-telegram-connect";
import { DataCollectionNotice } from "./data-collection-notice";
import { PageHeader } from "./page-header";
import { ProLock } from "./pro-lock";
import { ProTeaserLine } from "./pro-teaser";
import { SocialLinksRow } from "./social-links-row";
import { Wordmark } from "./wordmark";

// Without a ring class of its own a control falls back to the browser outline.
describe("hand-rolled buttons and links", () => {
  it.each([
    ["ChoiceTile", "button", <ChoiceTile key="c">Tile</ChoiceTile>],
    ["ColorPicker", "button", <ColorPicker key="c" label="Colour" value="#000000" onChange={() => {}} />],
    ["CustomerTelegramConnect", "link", <CustomerTelegramConnect key="c" deepLink="https://t.me/x" linkLabel="Connect" />],
    ["DataCollectionNotice", "link", <DataCollectionNotice key="c" purpose="your order" />],
    ["PageHeader back", "link", <PageHeader key="c" title="Menu" back={{ href: "/", label: "Back" }} />],
    ["ProLock", "link", <ProLock key="c" label="Labels" href="/plan" />],
    ["ProTeaserLine", "link", <ProTeaserLine key="c" href="/plan">More stats</ProTeaserLine>],
    ["SocialLinksRow", "link", <SocialLinksRow key="c" links={{ website: "https://example.com" }} />],
    ["Wordmark", "link", <Wordmark key="c" href="/">qkit</Wordmark>],
  ] as const)("%s shows the kit's ring", (_name, role, element) => {
    render(element);
    expect(screen.getByRole(role)).toHaveClass("focus-visible:ring-2", "focus-visible:ring-ring");
  });
});
