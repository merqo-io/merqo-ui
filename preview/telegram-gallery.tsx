import * as React from "react";
import { ToggleRow, VendorTelegramSection } from "../src";
import { qrSvg } from "../src/qr";
import { Button } from "../src/ui/button";

const LINK = "https://t.me/MerqoNotifyBot?start=preview0123456789";

const noop = async () => {};
const connect = async () => ({ deepLink: LINK, qrSvgMarkup: await qrSvg(LINK) });

export function TelegramGallery() {
  const [alerts, setAlerts] = React.useState(true);
  return (
    <>
      <VendorTelegramSection connected={false} onConnect={connect} onCheckConnection={noop} />
      <VendorTelegramSection connected onDisconnect={noop} />
      <VendorTelegramSection connected onDisconnect={noop}>
        <ToggleRow id="preview-stock-alerts" label="Send low-stock alerts" checked={alerts} onCheckedChange={setAlerts} />
        <p className="text-sm text-muted-foreground">Last alert sent 30 Dec 2026, 3:15 pm (Singapore time).</p>
        <Button type="button" variant="outline" size="sm" className="self-start">
          Send a test message
        </Button>
      </VendorTelegramSection>
      <VendorTelegramSection connected="unknown" onCheckConnection={noop} />
    </>
  );
}
