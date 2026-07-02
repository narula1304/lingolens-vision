import { useState, useRef, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Camera, CameraOff, Activity, Loader2 } from "lucide-react";

interface DetectionResult {
  text: string;
  confidence: number;
  timestamp: Date;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TextToImage = () => {
  const [isCamera, setIsCamera] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionResults, setDetectionResults] = useState<DetectionResult[]>([]);
  const [currentDetection, setCurrentDetection] = useState<DetectionResult | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [predictedClass, setPredictedClass] = useState("Object Detection");
  const [confidence, setConfidence] = useState(85.7);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureFrameAsFile = (): File | null => {
  const video = videoRef.current;
  if (!video) return null;

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL("image/jpeg");

  const byteString = atob(dataUrl.split(",")[1]);
  const mimeString = dataUrl.split(",")[0].split(":")[1].split(";")[0];

  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }

  const blob = new Blob([ab], { type: mimeString });
  return new File([blob], "frame.jpg", { type: mimeString });
};

  
  
  const startCamera = useCallback(async () => {

  try {
    const videoElement = videoRef.current;
    if (!videoElement) {
      toast.error("Video element not ready. Try again.");
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error("Camera not supported by this browser.");
      return;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 30 },
      },
    });

    streamRef.current = stream;
    videoElement.srcObject = stream;

    videoElement.onloadedmetadata = () => {
      videoElement
        .play()
        .then(() => {
          setIsCamera(true);
          toast.success("Camera connected successfully!");
        })
        .catch((err) => {
          console.error("Autoplay error:", err);
          toast.success("Camera connected, but autoplay was blocked.");
          setIsCamera(true);
        });
    };

    videoElement.onerror = (error) => {
      console.error("Video error:", error);
      toast.error("Video playback error.");
    };
  } catch (err: any) {
    console.error("Camera access failed:", err);
    setIsCamera(false);
    toast.error(`Camera access failed: ${err.message}`);
  }
}, []);


  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.onloadedmetadata = null;
      videoRef.current.onerror = null;
    }

    setIsCamera(false);
    setIsDetecting(false);

    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    toast.info("Camera disconnected.");
  }, []);

  const sendFrameToBackend = useCallback(async () => {
  if (!isDetecting || !videoRef.current) return;

  const video = videoRef.current;

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    toast.error("Failed to get canvas context.");
    return;
  }

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  canvas.toBlob(async (blob) => {
    if (!blob) {
      toast.error("Failed to capture frame.");
      return;
    }

    const file = new File([blob], "frame.jpg", { type: "image/jpeg" });
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/predict/speech/`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        toast.error(error.error || "Prediction failed");
        return;
      }

      const result = await response.json();
      const confidencePercentage = result.confidence;

      setPredictedClass(result.prediction);
      setConfidence(confidencePercentage);

      const newDetection = {
        text: result.prediction,
        confidence: confidencePercentage,
        timestamp: new Date(),
      };

      setCurrentDetection(newDetection);
      setDetectionResults((prev) => [newDetection, ...prev.slice(0, 9)]);
    } catch (err) {
      console.error("Error:", err);
      toast.error("Backend not reachable");
    }
  }, "image/jpeg");
}, [isDetecting]);

  const startDetection = useCallback(() => {

  if (!isCamera) {
    toast.error("Please start the camera first.");
    return;
  }

  setIsDetecting(true);
  toast.success("Real-time detection started!");

  detectionIntervalRef.current = setInterval(async () => {
    await sendFrameToBackend();
  }, 500);
}, [isCamera, sendFrameToBackend]);

  useEffect(() => {
  if (isCamera) {
    startDetection();
  }
}, [isCamera, startDetection]);



  const stopDetection = useCallback(() => {
    setIsDetecting(false);
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    toast.info("Detection stopped.");
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  




  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-hero bg-clip-text text-transparent">
              Real-Time Vision Analysis
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Use your camera to analyze objects and text in real-time with our advanced AI technology.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="text-foreground">Camera Feed</span>
                    <Badge variant={isCamera ? "default" : "secondary"}>
                      {isCamera ? "Live" : "Inactive"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div
  className={`camera-preview aspect-video bg-muted/20 flex items-center justify-center mb-4 relative ${
    isCamera ? 'active' : ''
  }`}
>
  <video
    ref={videoRef}
    autoPlay
    playsInline
    muted
    className={`w-full h-full object-cover rounded-lg ${
      isCamera ? 'block' : 'hidden'
    }`}
  />
  {!isCamera && (
    <div className="absolute inset-0 flex items-center justify-center text-center">
      <div>
        <CameraOff className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
        <p className="text-muted-foreground">Camera not connected</p>
        <p className="text-sm text-muted-foreground">Click "Start Camera" to begin</p>
      </div>
    </div>
  )}

  {/* Focus frame corners, only when camera is active */}
  {isCamera && (
    <div className="absolute inset-0 border-2 border-primary/30 rounded-xl pointer-events-none">
      <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-primary rounded-tl-lg"></div>
      <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-primary rounded-tr-lg"></div>
      <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-primary rounded-bl-lg"></div>
      <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-primary rounded-br-lg"></div>
    </div>
  )}
</div>


                  <div className="flex flex-wrap gap-3 justify-center">
                    {!isCamera ? (
                      <Button
                        onClick={startCamera}
                        size="lg"
                        className="bg-gradient-primary hover:shadow-glow transition-all duration-300"
                      >
                        Start Camera
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={stopCamera}
                          variant="destructive"
                          size="lg"
                        >
                          Stop Camera
                        </Button>
                      </>
                    )}
                  </div>

                  {error && (
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-center">
                      {error}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Analysis Results</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-2">
                      Detected Object
                    </label>
                    <div className="p-4 bg-surface rounded-lg border border-border">
                      <p className="text-xl font-semibold text-foreground">{predictedClass}</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-2">
                      Confidence Score
                    </label>
                    <div className="p-4 bg-surface rounded-lg border border-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl font-bold text-foreground">
                          {confidence > 0 ? `${confidence}%` : "N/A"}
                        </span>
                        <Badge variant={confidence > 80 ? "default" : confidence > 60 ? "secondary" : "destructive"}>
                          {confidence > 80 ? "High" : confidence > 60 ? "Medium" : "Low"}
                        </Badge>
                      </div>
                      {confidence > 0 && (
                        <div className="w-full bg-muted rounded-full h-2">
                          <div className="bg-gradient-primary h-2 rounded-full transition-all duration-500" style={{ width: `${confidence}%` }} />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-surface rounded-lg border border-border">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${isCamera ? 'bg-success animate-pulse' : 'bg-muted'}`} />
                      <span className="text-sm text-muted-foreground">
                        {isCamera ? "Camera active - Real-time analysis" : "Camera inactive"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader>
                  <CardTitle className="text-foreground">How to Use</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-3 text-sm text-muted-foreground">
                    {["Click \"Start Camera\" to activate your webcam", "Point the camera at objects you want to analyze", "View real-time predictions and confidence scores", "Use \"Analyze Frame\" for detailed analysis"].map((step, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mt-0.5">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TextToImage;
