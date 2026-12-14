import { Camera as CameraIcon, SwitchCamera } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n-os";
import { useOs } from "@/lib/os";
import { useSystem } from "@/lib/system";
import { vfs } from "@/lib/vfs";

export function CameraApp() {
  const t = useT();
  const os = useOs();
  const sys = useSystem();
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(false);
  const [shots, setShots] = useState<string[]>([]);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let cancelled = false;
    setError("");
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((x) => x.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() =>
        setError(
          t(
            "Impossible d'acceder a la camera. Autorise-la dans le navigateur, ou verifie qu'un peripherique est branche.",
            "Could not access the camera. Allow it in the browser, or check that a device is connected.",
          ),
        ),
      );
    if (!navigator.mediaDevices)
      setError(
        t(
          "La camera n'est pas disponible ici (connexion non securisee ?).",
          "The camera is not available here (insecure connection?).",
        ),
      );
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, [facing, t]);

  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0);
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    c.toBlob((blob) => {
      if (!blob) return;
      void vfs
        .writeBlob(
          "pictures",
          `Photo ${new Date().toLocaleString().replace(/[/:]/g, "-")}.png`,
          blob,
          "image/png",
        )
        .then((node) => {
          setShots((s) => [URL.createObjectURL(blob), ...s].slice(0, 6));
          sys.notify({
            title: t("Photo enregistree", "Photo saved"),
            body: node.name,
            app: "camera",
          });
        });
    });
  };

  return (
    <div className="relative flex h-full flex-col bg-black text-white">
      {error ? (
        <p className="m-auto max-w-sm p-6 text-center text-sm text-white/80">{error}</p>
      ) : (
        <video
          ref={video}
          autoPlay
          playsInline
          muted
          className={`min-h-0 flex-1 object-cover ${facing === "user" ? "-scale-x-100" : ""}`}
        />
      )}
      <div
        className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-150 ${flash ? "opacity-90" : "opacity-0"}`}
      />
      <div className="flex items-center justify-between gap-4 bg-black/70 p-3">
        <div className="flex w-28 gap-1">
          {shots.slice(0, 3).map((s) => (
            <button key={s} type="button" onClick={() => os.open("photos")} aria-label="Photos">
              <img src={s} alt="" className="h-10 w-10 rounded-md object-cover" />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={shoot}
          disabled={!!error}
          aria-label={t("Prendre une photo", "Take a photo")}
          className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 transition-transform active:scale-90 disabled:opacity-40"
        >
          <CameraIcon className="h-6 w-6" />
        </button>
        <div className="flex w-28 justify-end">
          <button
            type="button"
            onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))}
            aria-label={t("Changer de camera", "Switch camera")}
            className="rounded-full bg-white/15 p-3 hover:bg-white/25"
          >
            <SwitchCamera className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
