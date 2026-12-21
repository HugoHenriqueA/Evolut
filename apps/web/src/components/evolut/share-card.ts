export async function shareCard(canvas: HTMLCanvasElement, filename: string, title: string) {
  const data = canvas.toDataURL("image/png");
  if (data === "data:,") return "Não foi possível gerar a imagem. Tente novamente.";

  const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (character) => character.charCodeAt(0));
  const file = new File([bytes], filename, { type: "image/png" });
  try {
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title });
      return "";
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "";
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "Download da imagem solicitado.";
}
