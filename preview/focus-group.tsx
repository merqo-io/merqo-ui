import { LegalFooterLinks } from "../src/legal-footer-links";
import { Button } from "../src/ui/button";
import { Card, CardContent } from "../src/ui/card";
import { Checkbox } from "../src/ui/checkbox";
import { Input } from "../src/ui/input";
import { Switch } from "../src/ui/switch";

export function FocusGroup() {
  return (
    <section data-group="Focus rings and flat card" className="space-y-4 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">Focus rings and flat card</h2>
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Button>Start orders</Button>
          <Button variant="destructive">Delete stall</Button>
          <Input aria-label="Booth name" className="w-40" />
          <Input aria-label="Invalid email" aria-invalid defaultValue="ah seng" className="w-40" />
          <Checkbox aria-label="Open today" defaultChecked />
          <Switch aria-label="Accept orders" defaultChecked />
          <LegalFooterLinks className="text-sm" />
        </CardContent>
      </Card>
    </section>
  );
}
