"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./PlayersPanel.module.css";

type CameraFacing = "user" | "environment";

export function CameraDialog({
  open,
  onClose,
  onCapture,
}: {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("environment");
  const [canSwitch, setCanSwitch] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const mirrored = facing === "user";

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  async function startCamera(nextFacing: CameraFacing) {
    stopCamera();
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      const settings = stream.getVideoTracks()[0]?.getSettings();
      const actual = settings?.facingMode === "user" || settings?.facingMode === "environment" ? settings.facingMode : nextFacing;
      setFacing(actual);
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");
      const mobile = window.matchMedia("(max-width: 820px)").matches;
      setCanSwitch(cameras.length > 1 || mobile);
    } catch {
      if (nextFacing === "environment") {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "user" } },
            audio: false,
          });
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setFacing("user");
          setCanSwitch(false);
          return;
        } catch {
          // Fall through to the same message used when no camera is available.
        }
      }
      setCameraError("Não foi possível acessar a câmera. Use 'Escolher arquivo'.");
    }
  }

  useEffect(() => {
    if (!open) {
      stopCamera();
      dialogRef.current?.close();
      return;
    }

    let cancelled = false;
    dialogRef.current?.showModal();

    async function openRearCamera() {
      stopCamera();
      setCameraError("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        const settings = stream.getVideoTracks()[0]?.getSettings();
        const actual =
          settings?.facingMode === "user" || settings?.facingMode === "environment" ? settings.facingMode : "environment";
        setFacing(actual);
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;
        const cameras = devices.filter((device) => device.kind === "videoinput");
        const mobile = window.matchMedia("(max-width: 820px)").matches;
        setCanSwitch(cameras.length > 1 || mobile);
      } catch {
        if (cancelled) return;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "user" } },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setFacing("user");
          setCanSwitch(window.matchMedia("(max-width: 820px)").matches);
        } catch {
          if (!cancelled) {
            setCameraError("Não foi possível acessar a câmera. Use 'Escolher arquivo'.");
          }
        }
      }
    }

    void openRearCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open]);

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("Não foi possível capturar a foto.");
      return;
    }
    if (mirrored) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) {
      setCameraError("Não foi possível capturar a foto.");
      return;
    }
    onCapture(new File([blob], "camera.jpg", { type: "image/jpeg" }));
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Tirar foto do jogador"
      onClose={onClose}
    >
      <h2>Tirar foto</h2>
      <video
        ref={videoRef}
        className={mirrored ? styles.cameraMirrored : undefined}
        autoPlay
        playsInline
        muted
      />
      {canSwitch ? (
        <div className={styles.photoActions}>
          <button
            type="button"
            className={styles.smallBtn}
            aria-pressed={facing === "environment"}
            onClick={() => void startCamera("environment")}
          >
            Câmera traseira
          </button>
          <button
            type="button"
            className={styles.smallBtn}
            aria-pressed={facing === "user"}
            onClick={() => void startCamera("user")}
          >
            Câmera frontal
          </button>
        </div>
      ) : null}
      <p className={styles.error} role="alert">
        {cameraError}
      </p>
      <div className={styles.photoActions}>
        <button type="button" className={styles.primary} onClick={() => void capturePhoto()}>
          Capturar
        </button>
        <button type="button" className={styles.smallBtn} onClick={onClose}>
          Cancelar
        </button>
      </div>
    </dialog>
  );
}
