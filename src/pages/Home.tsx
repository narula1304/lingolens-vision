import Navbar from "@/components/Navbar";

const Home = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      {/* Hero Section */}
      <div className="pt-20 min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-subtle opacity-50" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-pulse delay-1000" />
        
        {/* Main Content */}
        <div className="relative z-10 text-center max-w-4xl mx-auto px-4">
          {/* Large Title */}
          <h1 className="text-6xl md:text-8xl font-bold mb-6 bg-gradient-hero bg-clip-text text-transparent animate-in slide-in-from-bottom-4 duration-1000">
            LingoLens
          </h1>
          
          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 animate-in slide-in-from-bottom-4 duration-1000 delay-200">
            Bridging Communication Through Vision
          </p>
          
          {/* About Us Section */}
          <div className="bg-card/50 backdrop-blur-sm border border-border rounded-2xl p-8 md:p-12 shadow-card animate-in slide-in-from-bottom-4 duration-1000 delay-400">
            <h2 className="text-3xl md:text-4xl font-semibold mb-6 text-foreground">
              About Us
            </h2>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
              LingoLens revolutionizes communication by transforming visual content into meaningful insights. 
              Our cutting-edge technology combines computer vision and artificial intelligence to break down 
              language barriers and make information accessible to everyone. Whether you're translating text 
              from images or understanding visual content in real-time, LingoLens empowers you to see the 
              world through a new lens of understanding.
            </p>
            
            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-6 mt-12">
              <div className="text-center p-6 rounded-xl bg-surface/50 border border-border">
                <div className="w-12 h-12 bg-gradient-primary rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">👁️</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-foreground">Visual Recognition</h3>
                <p className="text-sm text-muted-foreground">Advanced AI-powered image analysis and text recognition</p>
              </div>
              
              <div className="text-center p-6 rounded-xl bg-surface/50 border border-border">
                <div className="w-12 h-12 bg-gradient-secondary rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">🌐</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-foreground">Real-time Processing</h3>
                <p className="text-sm text-muted-foreground">Instant analysis and translation capabilities</p>
              </div>
              
              <div className="text-center p-6 rounded-xl bg-surface/50 border border-border">
                <div className="w-12 h-12 bg-gradient-primary rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl">🔗</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-foreground">Bridge Communication</h3>
                <p className="text-sm text-muted-foreground">Breaking down barriers between languages and cultures</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;