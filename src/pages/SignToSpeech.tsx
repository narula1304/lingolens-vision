import { useState, useRef, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Camera, CameraOff, Delete, Trash2, Volume2, Loader2 } from "lucide-react";

interface DetectionResult {
  text: string;
  confidence: number;
  timestamp: Date;
}

const WINDOW_SIZE = 60;
const CONF_THRESHOLD = 0.7;
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const SignToSpeech = () => {
  const [isCamera, setIsCamera] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionResults, setDetectionResults] = useState<DetectionResult[]>([]);
  const [currentDetection, setCurrentDetection] = useState<DetectionResult | null>(null);
  const [predictedClass, setPredictedClass] = useState("Object Detection");
  const [confidence, setConfidence] = useState(0);
  const [formingSentence, setFormingSentence] = useState<string[]>([]);
  const [wordsDisplay, setWordsDisplay] = useState<string[]>([]);
  const [tense, setTense] = useState("present");
  const [sentenceType, setSentenceType] = useState("statement");
  const [language, setLanguage] = useState("english");
  const [convertedText, setConvertedText] = useState("");
  const [isConverting, setIsConverting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentPredictionText, setCurrentPredictionText] = useState("Detecting...");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Use a ref to maintain prediction buffer across re-renders
  const predictionsBufferRef = useRef<(string | null)[]>([]);

  // Function to update prediction buffer and forming sentence
  // Update forming sentence buffer with prediction and confidence
function updatePrediction(predictedClass: string | null, confidence: number) {
  let currentText = "Detecting...";

  if (predictedClass && confidence > CONF_THRESHOLD) {
    predictionsBufferRef.current.push(predictedClass);
    currentText = `${predictedClass} (${(confidence * 100).toFixed(1)}%)`;
  } else {
    predictionsBufferRef.current.push(null);
  }

  setCurrentPredictionText(currentText);

  if (predictionsBufferRef.current.length === WINDOW_SIZE) {
    const validPredictions = predictionsBufferRef.current.filter((p) => p !== null) as string[];

    if (validPredictions.length > 0) {
      const counts: Record<string, number> = {};
      validPredictions.forEach((p) => {
        counts[p] = (counts[p] || 0) + 1;
      });

      const mostCommon = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];

      setFormingSentence((prev) => {
        if (prev.length === 0 || prev[prev.length - 1] !== mostCommon) {
          return [...prev, mostCommon];
        }
        return prev;
      });
    }

    predictionsBufferRef.current = [];
  }
}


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
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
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
      streamRef.current.getTracks().forEach((track) => track.stop());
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
        setFormingSentence(result.forming_sentence)

        const newDetection: DetectionResult = {
          text: result.prediction,
          confidence: confidencePercentage,
          timestamp: new Date(),
        };

        setCurrentDetection(newDetection);
        setDetectionResults((prev) => [newDetection, ...prev.slice(0, 9)]);

        // Update forming sentence buffer with prediction and confidence
        updatePrediction(result.prediction, confidencePercentage);

      } catch (err) {
        console.error("Error:", err);
        toast.error("Backend not reachable");
      }
    }, "image/jpeg");
  }, [isDetecting]);

  const startDetection = useCallback(() => {
    if (!isCamera) return toast.error("Start camera first.");
    setIsDetecting(true);
    toast.success("Detection started!");
    detectionIntervalRef.current = setInterval(async () => {
    await sendFrameToBackend();
  }, 500);
  }, [isCamera, sendFrameToBackend]);

  useEffect(() => {
    if (isCamera) startDetection();
  }, [isCamera, startDetection]);

  const stopDetection = useCallback(() => {
    setIsDetecting(false);
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
    toast.info("Detection stopped.");
  }, []);

  
  const handleBackspace = async() => {
    await fetch(`${API_URL}/backspace/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sentence: formingSentence }),
    });
    setWordsDisplay((prev) => prev.slice(0, -1));
    setFormingSentence((prev) => prev.slice(0, -1));
  };

 

  const clearFormingSentence = async () => {
    await fetch(`${API_URL}/clear/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sentence: formingSentence }),
    });
    // Clear local state
    setFormingSentence([]);
  }

  const handleConvertToSentence = async () => {
  if (formingSentence.length === 0) {
    toast.error("No words detected yet.");
    return;
  }

  setIsConverting(true);
  try {
    const response = await fetch(`${API_URL}/refine/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tense,
        sentenceType,
        language,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to convert sentence.");
    }

    const data = await response.json();
    setConvertedText(data.corrected_sentence);
    toast.success("Sentence converted!");
  } catch (err: any) {
    console.error("Conversion failed:", err);
    toast.error(err.message || "Something went wrong.");
  } finally {
    setIsConverting(false);
  }
};


  async function handleSpeak(sentence: string, selectedLanguage: string) {
  // Step 1: Map of language names to gTTS-compatible language codes
  const languageCodeMap: Record<string, string> = {
    english: "en",
    hindi: "hi",
    french: "fr",
    german: "de",
    spanish: "es",
    bengali: "bn",
    tamil: "ta",
    telugu: "te",
    // Add more if needed
  };

  // Step 2: Get the corresponding language code
  const languageCode = languageCodeMap[selectedLanguage];
  if (!languageCode) {
    console.error("Unsupported language:", selectedLanguage);
    return;
  }

  try {
    // Step 3: Call your backend `/speak/` endpoint
    const response = await fetch(`${API_URL}/speak/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sentence: sentence,
        language: languageCode,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to get speech audio");
    }

    // Step 4: Play the returned audio blob
    const audioBlob = await response.blob();
    const audioURL = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioURL);
    audio.play();
  } catch (error) {
    console.error("Speech playback failed:", error);
  }
}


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
              Sign to Speech
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Convert sign language to spoken words in real-time with customizable grammar and language options.
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Camera Feed */}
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
                  <div className={`camera-preview aspect-video bg-muted/20 flex items-center justify-center mb-4 relative ${isCamera ? 'active' : ''}`}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover rounded-lg ${isCamera ? 'block' : 'hidden'}`}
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
                      <Button onClick={startCamera} size="lg" className="bg-gradient-primary hover:shadow-glow">
                        Start Camera
                      </Button>
                    ) : (
                      <Button onClick={stopCamera} variant="destructive" size="lg">
                        Stop Camera
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Detected Words */}
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Detected Words</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="min-h-[100px] p-4 bg-surface border border-border rounded-lg">
                    <div className="flex flex-wrap gap-2">
                      {formingSentence.length > 0 ? (
                        formingSentence.map((w, i) => (
                          <Badge key={i} variant="outline" className="text-sm">{w}</Badge>
                        ))
                      ) : (
                        <p className="text-muted-foreground">Detected words will appear here...</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 justify-center">
                    <Button onClick={handleBackspace} variant="outline" size="sm" disabled={formingSentence.length === 0}>
                      <Delete className="w-4 h-4 mr-2" /> Backspace
                    </Button>
                    <Button onClick={clearFormingSentence} variant="outline" size="sm" disabled={formingSentence.length === 0}>
                      <Trash2 className="w-4 h-4 mr-2" /> Clear
                    </Button>
                    <Button onClick={handleConvertToSentence} className="bg-gradient-primary hover:shadow-glow" disabled={formingSentence.length === 0 || isConverting}>
                      {isConverting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Detect & Convert
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Converted Text */}
              {convertedText && (
                <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                  <CardHeader><CardTitle className="text-foreground">Converted Text</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-surface border border-border rounded-lg">
                      <p className="text-lg text-foreground">{convertedText}</p>
                    </div>
                    <div className="flex justify-center">
                      <Button onClick={() => handleSpeak(convertedText, language)} className="bg-gradient-primary hover:shadow-glow" disabled={isSpeaking}>
                        {isSpeaking ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Volume2 className="w-4 h-4 mr-2" />} Speak
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Grammar Options */}
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Grammar Options</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground block mb-2">Tense</label>
                      <Select value={tense} onValueChange={setTense}>
                        <SelectTrigger><SelectValue placeholder="Select tense" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="past">Past</SelectItem>
                          <SelectItem value="present">Present</SelectItem>
                          <SelectItem value="future">Future</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground block mb-2">Type</label>
                      <Select value={sentenceType} onValueChange={setSentenceType}>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="statement">Statement</SelectItem>
                          <SelectItem value="question">Question</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground block mb-2">Language</label>
                      <Select value={language} onValueChange={setLanguage}>
                        <SelectTrigger><SelectValue placeholder="Select language" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="english">English</SelectItem>
                          <SelectItem value="spanish">Spanish</SelectItem>
                          <SelectItem value="french">French</SelectItem>
                          <SelectItem value="german">German</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              
            </div>

            <div className="space-y-6">
              {/* Analysis Results */}
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader><CardTitle className="text-foreground">Analysis Results</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-2">Detected Sign</label>
                    <div className="p-4 bg-surface rounded-lg border border-border">
                      <p className="text-xl font-semibold text-foreground">{predictedClass}</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground block mb-2">Confidence Score</label>
                    <div className="p-4 bg-surface rounded-lg border border-border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl font-bold text-foreground">{confidence.toFixed(1)}%</span>
                        <Badge variant={confidence > 80 ? "default" : confidence > 60 ? "secondary" : "destructive"}>
                          {confidence > 80 ? "High" : confidence > 60 ? "Medium" : "Low"}
                        </Badge>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-gradient-primary h-2 rounded-full" style={{ width: `${confidence}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-surface rounded-lg border border-border">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${isCamera ? 'bg-success animate-pulse' : 'bg-muted'}`} />
                      <span className="text-sm text-muted-foreground">{isCamera ? "Camera active - Real-time analysis" : "Camera inactive"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* How to Use */}
              <Card className="bg-card/50 backdrop-blur-sm border-border shadow-card">
                <CardHeader><CardTitle className="text-foreground">How to Use</CardTitle></CardHeader>
                <CardContent>
                  <ol className="space-y-3 text-sm text-muted-foreground">
                    {[
                      "Start the camera and select grammar options",
                      "Perform sign language gestures",
                      "Watch words appear in the detected words area",
                      "Click 'Detect & Convert' to form a sentence",
                      "Use 'Speak' to hear the converted text"
                    ].map((step, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mt-0.5">
                          {i + 1}
                        </span>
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

export default SignToSpeech;
