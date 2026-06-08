import Link from "next/link";
import { Window } from "@/components/chrome/Window";
import { Mascot } from "@/components/chrome/Mascot";
import { Button } from "@/components/chrome/Button";

export default function NotFound() {
  return (
    <div className="crt relative min-h-screen p-4 md:p-8 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Window icon="🚫" title="ERROR.dlg" variant="coral">
          <div className="space-y-3 text-ink">
            <div className="flex items-start gap-3">
              <Mascot mood="tired" size={88} />
              <div>
                <div className="font-display font-bold text-[24px] leading-tight">404</div>
                <div className="font-mono text-[12px] text-ink/70">A flat that doesn&rsquo;t exist.</div>
                <p className="font-sans text-[14px] mt-2">
                  No wallpaper. No floorplan. No agent. Move on.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Link href="/desk">
                <Button variant="default">Back to desktop</Button>
              </Link>
              <Link href="/">
                <Button variant="amber">Home</Button>
              </Link>
            </div>
          </div>
        </Window>
      </div>
    </div>
  );
}
