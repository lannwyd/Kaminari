import { useCallback, useEffect, useRef, useState } from "react"
import { ImagePlus, RotateCw, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react"

export type ImageShape = "circle" | "rounded" | "free"

interface ImageAdjustModalProps {
    file: File
    shape: ImageShape
    title?: string
    confirmLabel?: string
    onCancel: () => void
    onConfirm: (editedFile: File) => void | Promise<void>
}

interface ImageDims {
    natW: number
    natH: number
}

const MAX_FREE_W = 360
const MAX_FREE_H = 240
const SQUARE_VIEW = 260
const SQUARE_EXPORT = 512
const MAX_FREE_EXPORT = 1600

function computeGeometry(dims: ImageDims, rotation: number, shape: ImageShape) {
    const swapped = rotation % 180 !== 0
    const rotW = swapped ? dims.natH : dims.natW
    const rotH = swapped ? dims.natW : dims.natH

    if (shape === "free") {
        const minScale = Math.min(MAX_FREE_W / rotW, MAX_FREE_H / rotH)
        const frameW = Math.max(160, Math.round(rotW * minScale))
        const frameH = Math.max(120, Math.round(rotH * minScale))
        const baseScale = Math.max(frameW / rotW, frameH / rotH)
        return { rotW, rotH, frameW, frameH, baseScale }
    }

    const frameW = SQUARE_VIEW
    const frameH = SQUARE_VIEW
    const baseScale = Math.max(frameW / rotW, frameH / rotH)
    return { rotW, rotH, frameW, frameH, baseScale }
}

function clampOffset(
    x: number,
    y: number,
    rotW: number,
    rotH: number,
    baseScale: number,
    zoom: number,
    frameW: number,
    frameH: number
) {
    const maxX = Math.max(0, (rotW * baseScale * zoom - frameW) / 2)
    const maxY = Math.max(0, (rotH * baseScale * zoom - frameH) / 2)
    return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
    }
}

function renderToCanvas(
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    outW: number,
    outH: number,
    ratio: number,
    baseScale: number,
    zoom: number,
    rotation: number,
    offset: { x: number; y: number }
) {
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, outW, outH)
    ctx.save()
    ctx.translate(outW / 2 + offset.x * ratio, outH / 2 + offset.y * ratio)
    ctx.rotate((rotation * Math.PI) / 180)
    const drawScale = baseScale * zoom * ratio
    ctx.drawImage(
        img,
        (-img.naturalWidth * drawScale) / 2,
        (-img.naturalHeight * drawScale) / 2,
        img.naturalWidth * drawScale,
        img.naturalHeight * drawScale
    )
    ctx.restore()
}

function canvasToFile(canvas: HTMLCanvasElement, original: File): Promise<File> {
    const mime = original.type === "image/webp" || original.type === "image/png" ? original.type : "image/jpeg"
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"
    const baseName = original.name.replace(/\.[^.]+$/, "") || "image"

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error("Could not encode image"))
                    return
                }
                resolve(new File([blob], `${baseName}.${ext}`, { type: mime }))
            },
            mime,
            0.92
        )
    })
}

export default function ImageAdjustModal({
    file,
    shape,
    title = "Adjust Image",
    confirmLabel = "Apply",
    onCancel,
    onConfirm,
}: ImageAdjustModalProps) {
    const [activeFile, setActiveFile] = useState<File>(file)
    const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null)
    const [dims, setDims] = useState<ImageDims | null>(null)
    const [zoom, setZoom] = useState(1)
    const [rotation, setRotation] = useState(0)
    const [offset, setOffset] = useState({ x: 0, y: 0 })
    const [saving, setSaving] = useState(false)

    const canvasRef = useRef<HTMLCanvasElement>(null)
    const replaceInputRef = useRef<HTMLInputElement>(null)
    const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

    useEffect(() => {
        setActiveFile(file)
    }, [file])

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !saving) onCancel()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onCancel, saving])

    useEffect(() => {
        const url = URL.createObjectURL(activeFile)
        const img = new Image()
        img.onload = () => {
            setImgEl(img)
            setDims({ natW: img.naturalWidth, natH: img.naturalHeight })
            setZoom(1)
            setRotation(0)
            setOffset({ x: 0, y: 0 })
        }
        img.src = url
        return () => URL.revokeObjectURL(url)
    }, [activeFile])

    const geo = dims ? computeGeometry(dims, rotation, shape) : null

    useEffect(() => {
        if (!canvasRef.current || !imgEl || !geo) return
        const clamped = clampOffset(offset.x, offset.y, geo.rotW, geo.rotH, geo.baseScale, zoom, geo.frameW, geo.frameH)
        renderToCanvas(canvasRef.current, imgEl, geo.frameW, geo.frameH, 1, geo.baseScale, zoom, rotation, clamped)
    }, [imgEl, geo, zoom, rotation, offset])

    const applyClampedOffset = useCallback(
        (nx: number, ny: number, nextZoom = zoom, nextRot = rotation) => {
            if (!dims) return
            const g = computeGeometry(dims, nextRot, shape)
            setOffset(clampOffset(nx, ny, g.rotW, g.rotH, g.baseScale, nextZoom, g.frameW, g.frameH))
        },
        [dims, shape, zoom, rotation]
    )

    const handleZoom = (nextZoom: number) => {
        const clampedZoom = Math.max(1, Math.min(3, nextZoom))
        setZoom(clampedZoom)
        applyClampedOffset(offset.x, offset.y, clampedZoom, rotation)
    }

    const handleRotate = () => {
        const nextRot = (rotation + 90) % 360
        setRotation(nextRot)
        setOffset({ x: 0, y: 0 })
    }

    const handleReset = () => {
        setZoom(1)
        setRotation(0)
        setOffset({ x: 0, y: 0 })
    }

    const handleApply = async () => {
        if (!imgEl || !geo || saving) return
        const untouchedGif =
            activeFile.type === "image/gif" && zoom === 1 && rotation === 0 && offset.x === 0 && offset.y === 0
        setSaving(true)
        try {
            if (untouchedGif) {
                await onConfirm(activeFile)
                return
            }

            const exportCanvas = document.createElement("canvas")
            const outW =
                shape === "free"
                    ? Math.min(MAX_FREE_EXPORT, Math.max(geo.frameW, Math.round(geo.rotW)))
                    : SQUARE_EXPORT
            const ratio = outW / geo.frameW
            const outH = Math.round(geo.frameH * ratio)
            const clamped = clampOffset(
                offset.x,
                offset.y,
                geo.rotW,
                geo.rotH,
                geo.baseScale,
                zoom,
                geo.frameW,
                geo.frameH
            )
            renderToCanvas(exportCanvas, imgEl, outW, outH, ratio, geo.baseScale, zoom, rotation, clamped)

            const edited = await canvasToFile(exportCanvas, activeFile)
            await onConfirm(edited)
        } finally {
            setSaving(false)
        }
    }

    const maskClass =
        shape === "circle" ? "rounded-full" : shape === "rounded" ? "rounded-2xl" : "rounded-lg"

    return (
        <div
            onClick={() => !saving && onCancel()}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70] p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-raised border border-line rounded-xl w-full max-w-md p-5 flex flex-col gap-4 shadow-2xl"
            >
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-semibold text-fg">{title}</p>
                        <p className="text-[11px] text-fg-muted mt-0.5">Drag to reposition, scroll or slide to zoom</p>
                    </div>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onCancel}
                        className="text-fg-muted hover:text-fg transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="bg-base border border-line rounded-xl p-4 flex items-center justify-center min-h-[260px]">
                    {geo ? (
                        <div
                            onPointerDown={(e) => {
                                e.currentTarget.setPointerCapture(e.pointerId)
                                dragRef.current = {
                                    startX: e.clientX,
                                    startY: e.clientY,
                                    origX: offset.x,
                                    origY: offset.y,
                                }
                            }}
                            onPointerMove={(e) => {
                                if (!dragRef.current) return
                                applyClampedOffset(
                                    dragRef.current.origX + (e.clientX - dragRef.current.startX),
                                    dragRef.current.origY + (e.clientY - dragRef.current.startY)
                                )
                            }}
                            onPointerUp={() => {
                                dragRef.current = null
                            }}
                            onWheel={(e) => {
                                e.preventDefault()
                                handleZoom(zoom + (e.deltaY < 0 ? 0.12 : -0.12))
                            }}
                            style={{ width: geo.frameW, height: geo.frameH }}
                            className={`relative overflow-hidden border-2 border-brand/70 shadow-lg cursor-grab active:cursor-grabbing touch-none ${maskClass}`}
                        >
                            <canvas ref={canvasRef} className="block w-full h-full" />
                        </div>
                    ) : (
                        <p className="text-xs text-fg-muted">Loading image...</p>
                    )}
                </div>

                <div className="flex items-center gap-2.5">
                    <ZoomOut size={14} className="text-fg-muted shrink-0" />
                    <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.02}
                        value={zoom}
                        onChange={(e) => handleZoom(Number(e.target.value))}
                        className="flex-1 accent-brand cursor-pointer"
                    />
                    <ZoomIn size={14} className="text-fg-muted shrink-0" />
                    <span className="text-[11px] font-mono text-fg-2 w-10 text-right">{zoom.toFixed(1)}x</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleRotate}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg-2 hover:text-fg cursor-pointer transition"
                        >
                            <RotateCw size={13} /> Rotate
                        </button>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg-2 hover:text-fg cursor-pointer transition"
                        >
                            <RotateCcw size={13} /> Reset
                        </button>
                    </div>

                    <input
                        ref={replaceInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) setActiveFile(f)
                            e.target.value = ""
                        }}
                    />
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => replaceInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-xs text-fg-2 hover:text-fg cursor-pointer transition"
                    >
                        <ImagePlus size={13} /> Change picture
                    </button>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-line">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onCancel}
                        className="px-4 py-2 rounded-lg bg-hover hover:bg-line text-fg text-xs font-medium cursor-pointer transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={!geo || saving}
                        onClick={() => void handleApply()}
                        className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer transition disabled:opacity-50"
                    >
                        {saving ? "Saving..." : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
