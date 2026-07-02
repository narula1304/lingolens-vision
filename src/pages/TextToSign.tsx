import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import { ArrowRight, Sparkles, RefreshCw } from "lucide-react";

// Import sign images
import beautiful from "@/dataset/IMG_E0253.jpeg";
import come from "@/dataset/IMG_E0329.jpeg";
import drink from "@/dataset/IMG_E0395.jpeg";
import eat from "@/dataset/IMG_E0260.jpeg";
import fine_okay from "@/dataset/IMG_E0335.jpeg";
import friend from "@/dataset/IMG_E0337.jpeg";
import go from "@/dataset/WIN_20250630_12_21_01_Pro.jpg";
import good from "@/dataset/WIN_20250630_12_22_29_Pro.jpg";
import happy from "@/dataset/WIN_20250630_12_23_19_Pro.jpg";
import he_she_they from "@/dataset/IMG_20250629_101929658.jpg";
import hello_hi from "@/dataset/WIN_20250630_12_25_16_Pro.jpg";
import help from "@/dataset/WIN_20250630_12_26_21_Pro.jpg";
import how from "@/dataset/WIN_20250630_12_26_59_Pro.jpg";
import hungry from "@/dataset/IMG_20250627_122129.jpg";
import i_me from "@/dataset/IMG_20250627_175702.jpg";
import like from "@/dataset/IMG_20250627_120605.jpg";
import love from "@/dataset/IMG_20250627_180118.jpg";
import my_mine from "@/dataset/IMG_20250627_101903.jpg";
import no from "@/dataset/IMG_20250627_180246.jpg";
import see_look from "@/dataset/IMG_20250628_200514177.jpg";
import sleep from "@/dataset/IMG-20250701-WA0035.jpg";
import sorry from "@/dataset/IMG_20250629_122804608.jpg";
import thankyou from "@/dataset/IMG_20250628_200557695.jpg";
import want from "@/dataset/IMG_20250628_200615777.jpg";
import we_us from "@/dataset/IMG-20250628-WA0119.jpg";
import what from "@/dataset/IMG-20250628-WA0039.jpg";
import when from "@/dataset/IMG-20250628-WA0089.jpg";
import where from "@/dataset/IMG-20250628-WA0036.jpg";
import yes from "@/dataset/IMG-20250628-WA0088.jpg";
import you_your from "@/dataset/IMG-20250628-WA0009.jpg";

// Sign language dictionary
const signMap: Record<string, string> = {
  "beautiful" : beautiful,
  "come" : come,
  "drink" : drink,
  "eat" : eat,
  "fine": fine_okay,
  "okay": fine_okay,
  "friend": friend,
  "go": go,
  "good": good,
  "happy": happy,
  "he": he_she_they,
  "she": he_she_they,
  "they": he_she_they,
  "hi": hello_hi,
  "hello": hello_hi,
  "help": help,
  "how": how,
  "hungry": hungry,
  "i": i_me,
  "me": i_me,
  "like": like,
  "love": love,
  "my": my_mine,
  "mine": my_mine,
  "no": no,
  "see": see_look,
  "look": see_look,
  "sleep": sleep,
  "sorry": sorry,
  "thank you": thankyou,
  "want": want,
  "we": we_us,
  "us": we_us,
  "what": what,
  "when": when,
  "where": where,
  "yes": yes,
  "you": you_your,
  "your": you_your
};

const TextToSign = () => {
  const [inputText, setInputText] = useState("");
  const [translatedSigns, setTranslatedSigns] = useState<Array<{ word: string; image?: string }>>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleTranslate = async () => {
    if (!inputText.trim()) return;

    setIsProcessing(true);
    
    // Simulate processing delay for better UX
    await new Promise(resolve => setTimeout(resolve, 800));

    // Split text into words and clean them
    const words = inputText
      .toLowerCase()
      .split(/\s+/)
      .filter(word => word.length > 0)
      .map(word => word.replace(/[^\w]/g, "")); // Remove punctuation

    // Map words to signs - only include words that have images
    const signs = words
      .filter(word => signMap[word]) // Only include words that exist in the map
      .map(word => ({
        word,
        image: signMap[word]
      }));

    setTranslatedSigns(signs);
    setIsProcessing(false);
  };

  const handleClear = () => {
    setInputText("");
    setTranslatedSigns([]);
  };

  const availableWords = Object.keys(signMap);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-20 pb-12">
        {/* Header Section */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-6">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Text to Sign Language</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-hero bg-clip-text text-transparent mb-6">
            Convert Text to
            <br />
            <span className="text-primary">Sign Language</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Enter any text and watch it transform into beautiful sign language gestures. 
            Perfect for learning and communication.
          </p>

        </div>

        {/* Input Section */}
        <Card className="max-w-4xl mx-auto mb-12 border-muted/40 bg-card/50 backdrop-blur-sm shadow-elegant">
          <CardContent className="p-8">
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium text-foreground mb-3 block">
                  Enter your text
                </label>
                <Textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type your message here... (e.g., 'Hello I want to eat')"
                  className="min-h-[120px] text-base border-muted/60 focus:border-primary/50 bg-background resize-none"
                />
              </div>

              <div className="flex gap-3 justify-center">
                <Button
                  onClick={handleTranslate}
                  disabled={!inputText.trim() || isProcessing}
                  className="px-8 py-3 font-medium bg-gradient-primary transition-all duration-300 hover:scale-105"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="w-4 h-4 mr-2" />
                      Translate to Signs
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleClear}
                  variant="outline"
                  className="px-6 py-3 font-medium border-muted/60 hover:bg-muted/50"
                >
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {translatedSigns.length > 0 && (
          <div className="max-w-6xl mx-auto animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                Your Sign Translation
              </h2>
              <p className="text-muted-foreground">
                {translatedSigns.length} sign{translatedSigns.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {/* Signs Grid */}
            <div className="overflow-x-auto pb-6">
              <div className="flex gap-6 min-w-fit px-4">
                {translatedSigns.map((sign, index) => (
                  <Card
                    key={`${sign.word}-${index}`}
                    className="min-w-[200px] border-muted/40 bg-card/80 backdrop-blur-sm transition-all duration-500 hover:scale-105 hover:border-primary/50"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <CardContent className="p-6 text-center">
                      <div className="space-y-4">
                        <div className="w-60 h-60 mx-auto bg-gradient-to-br from-muted/20 to-muted/40 rounded-xl p-4 flex items-center justify-center overflow-hidden">
                          <img
                            src={sign.image}
                            alt={`Sign for ${sign.word}`}
                            className="w-50 h-50 object-contain transition-transform duration-300 hover:scale-110"
                          />
                        </div>
                        <Badge className="bg-primary/10 text-primary border-primary/20 font-medium px-3 py-1 text-md">
                          {sign.word}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Translation Info */}
            <div className="text-center mt-8 text-sm text-muted-foreground">
              <p>
                Showing {translatedSigns.length} sign{translatedSigns.length !== 1 ? 's' : ''} for your message
              </p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {translatedSigns.length === 0 && inputText && (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-muted/20 to-muted/40 rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">
              Click "Translate to Signs" to see your text converted to sign language
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TextToSign;