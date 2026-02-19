import { useState, useRef, useCallback } from "react";
import axios from "axios";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, Image as ImageIcon, Loader2, Copy, Check, AlertCircle, CloudUpload } from "lucide-react";

const API_BASE = "http://127.0.0.1:5000/api";

// ─── Upload Tab ───────────────────────────────────────────────────────────────
function UploadTab() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [imageId, setImageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }
    setError(null);
    setImageId(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) handleFile(e.target.files[0]);
  };

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
  }, []);

  const upload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setImageId(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await axios.post(`${API_BASE}/uploadImage`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImageId(data.id ?? data.image_id ?? String(data));
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        err?.response?.data?.error ??
        (err?.code === "ERR_NETWORK" ? "Cannot reach server. Is Flask running on port 5000?" : err.message);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const copyId = () => {
    if (!imageId) return;
    navigator.clipboard.writeText(imageId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 cursor-pointer transition-colors
          ${dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/40"}`}
      >
        <CloudUpload className={`h-10 w-10 ${dragging ? "text-primary" : "text-muted-foreground"}`} />
        <p className="text-sm text-muted-foreground text-center">
          <span className="font-medium text-foreground">Click to select</span> or drag &amp; drop an image here
        </p>
        <p className="text-xs text-muted-foreground">PNG, JPG, GIF, WEBP, etc.</p>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
      </div>

      {/* Preview */}
      {preview && (
        <div className="rounded-xl overflow-hidden border bg-muted/30 flex items-center justify-center max-h-64">
          <img src={preview} alt="Preview" className="max-h-64 object-contain" />
        </div>
      )}

      {/* Upload button */}
      <Button onClick={upload} disabled={!file || loading} className="w-full" size="lg">
        {loading ? (
          <>
            <Loader2 className="animate-spin" />
            Uploading…
          </>
        ) : (
          <>
            <Upload />
            Upload Image
          </>
        )}
      </Button>

      {/* Success */}
      {imageId && (
        <div className="rounded-xl border bg-primary/5 p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground mb-1">Image ID</p>
            <Badge variant="secondary" className="font-mono text-sm truncate max-w-xs block">{imageId}</Badge>
          </div>
          <Button variant="outline" size="icon" onClick={copyId} title="Copy ID">
            {copied ? <Check className="text-primary" /> : <Copy />}
          </Button>
        </div>
      )}

      {/* Error */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

// ─── Fetch Tab ────────────────────────────────────────────────────────────────
function FetchTab() {
  const [imageId, setImageId] = useState("");
  const [loading, setLoading] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetch = async () => {
    if (!imageId.trim()) return;
    setLoading(true);
    setError(null);
    setImageData(null);
    try {
      const { data } = await axios.get(`${API_BASE}/fetchImage/${imageId.trim()}`);
      // Support both { image: "base64..." } and plain base64 string
      const raw: string = data?.image ?? data?.data ?? data;
      // Strip data URI prefix if already present
      const base64 = typeof raw === "string" && raw.startsWith("data:")
        ? raw
        : `data:image/png;base64,${raw}`;
      setImageData(base64);
    } catch (err: any) {
      const msg =
        err?.response?.status === 404
          ? "Image not found. Check the ID and try again."
          : err?.response?.data?.message ??
            err?.response?.data?.error ??
            (err?.code === "ERR_NETWORK" ? "Cannot reach server. Is Flask running on port 5000?" : err.message);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ID input */}
      <div className="flex gap-2">
        <Input
          placeholder="Enter image ID…"
          value={imageId}
          onChange={(e) => setImageId(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetch()}
          className="font-mono"
        />
        <Button onClick={fetch} disabled={!imageId.trim() || loading} size="default">
          {loading ? <Loader2 className="animate-spin" /> : <ImageIcon />}
          {loading ? "Fetching…" : "Fetch"}
        </Button>
      </div>

      {/* Result */}
      {imageData && (
        <div className="rounded-xl overflow-hidden border bg-muted/30 flex items-center justify-center">
          <img src={imageData} alt="Fetched" className="max-h-96 object-contain" />
        </div>
      )}

      {/* Error */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!imageData && !error && !loading && (
        <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
          <ImageIcon className="h-12 w-12 opacity-20" />
          <p className="text-sm">Enter an image ID above to retrieve it</p>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
const Index = () => (
  <div className="min-h-screen bg-background flex items-start justify-center pt-16 pb-16 px-4">
    <div className="w-full max-w-lg">
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Image Manager</h1>
        <p className="mt-2 text-muted-foreground text-sm">Upload images or retrieve them by ID from your local Flask server</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Tabs defaultValue="upload">
            <TabsList className="w-full mb-6">
              <TabsTrigger value="upload" className="flex-1 gap-2">
                <Upload className="h-4 w-4" /> Upload Image
              </TabsTrigger>
              <TabsTrigger value="fetch" className="flex-1 gap-2">
                <ImageIcon className="h-4 w-4" /> Fetch Image
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload">
              <UploadTab />
            </TabsContent>
            <TabsContent value="fetch">
              <FetchTab />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  </div>
);

export default Index;
