import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Upload, Sparkles } from "lucide-react";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CheckIn() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/checkin/:goalId");
  const goalId = params?.goalId ? parseInt(params.goalId) : null;

  const [reflection, setReflection] = useState("");
  const [mood, setMood] = useState<"excellent" | "good" | "neutral" | "bad" | "terrible" | "">("");
  const [progress, setProgress] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const { data: goal } = trpc.goals.get.useQuery(
    { id: goalId! },
    { enabled: !!goalId && isAuthenticated }
  );

  const createCheckInMutation = trpc.checkIns.create.useMutation();
  const uploadImageMutation = trpc.checkIns.uploadImage.useMutation();
  const generateReflectionMutation = trpc.checkIns.generateAIReflection.useMutation();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImages((prev) => [...prev, ...files]);

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewUrls((prev) => [...prev, event.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!reflection.trim()) {
      alert("Please write a reflection");
      return;
    }

    try {
      // Create check-in
      const result = await createCheckInMutation.mutateAsync({
        goalId: goalId!,
        reflection,
        mood: mood as any,
        progress: progress || undefined,
      });

      // Upload images if any
      if (images.length > 0) {
        for (const file of images) {
          const reader = new FileReader();
          reader.onload = async (event) => {
            const base64 = (event.target?.result as string).split(",")[1];
            await uploadImageMutation.mutateAsync({
              checkInId: result.id,
              imageData: base64,
              fileName: file.name,
            });
          };
          reader.readAsDataURL(file);
        }
      }

      // Navigate back
      navigate(`/goals/${goalId}`);
    } catch (error) {
      console.error("Error creating check-in:", error);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="container py-20 text-center space-y-6">
        <h1 className="text-3xl font-bold">Sign in to create check-ins</h1>
      </main>
    );
  }

  return (
    <main className="container py-12 space-y-8 max-w-2xl">
      {/* Header */}
      <div className="space-y-4">
        <button
          onClick={() => navigate(`/goals/${goalId}`)}
          className="flex items-center gap-2 text-accent hover:opacity-80 transition-opacity"
        >
          <ArrowLeft size={20} />
          Back to Goal
        </button>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold">Daily Check-in</h1>
          {goal && (
            <p className="text-lg text-muted-foreground">for {goal.title}</p>
          )}
        </div>
      </div>

      {/* Form */}
      <div className="card-apple space-y-6">
        {/* Mood Selection */}
        <div>
          <label className="block text-sm font-medium mb-2">How are you feeling today?</label>
          <Select value={mood} onValueChange={(value) => setMood(value as any)}>
            <SelectTrigger className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200">
              <SelectValue placeholder="Select your mood" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="excellent">😄 Excellent</SelectItem>
              <SelectItem value="good">🙂 Good</SelectItem>
              <SelectItem value="neutral">😐 Neutral</SelectItem>
              <SelectItem value="bad">😟 Bad</SelectItem>
              <SelectItem value="terrible">😢 Terrible</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Progress */}
        <div>
          <label className="block text-sm font-medium mb-2">Today's Progress</label>
          <Textarea
            placeholder="What did you accomplish today?"
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
            rows={3}
          />
        </div>

        {/* Reflection */}
        <div>
          <label className="block text-sm font-medium mb-2">Reflection & Insights</label>
          <Textarea
            placeholder="Write your thoughts, feelings, and insights about today..."
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-input border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent transition-colors duration-200"
            rows={6}
          />
          <p className="text-xs text-muted-foreground mt-2">
            {reflection.length} characters
          </p>
        </div>

        {/* Image Upload */}
        <div>
          <label className="block text-sm font-medium mb-2">Add Photos (optional)</label>
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-accent transition-colors">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
              id="image-input"
            />
            <label htmlFor="image-input" className="cursor-pointer space-y-2">
              <Upload size={32} className="mx-auto text-muted-foreground" />
              <p className="font-medium">Click to upload or drag and drop</p>
              <p className="text-sm text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
            </label>
          </div>

          {/* Image Previews */}
          {previewUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-4 mt-4">
              {previewUrls.map((url, index) => (
                <div key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Preview ${index}`}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => handleRemoveImage(index)}
                    className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg"
                  >
                    <span className="text-white font-medium">Remove</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end pt-4 border-t border-border">
          <Button
            variant="outline"
            onClick={() => navigate(`/goals/${goalId}`)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createCheckInMutation.isPending || !reflection.trim()}
            className="bg-accent text-accent-foreground hover:opacity-90"
          >
            {createCheckInMutation.isPending ? "Saving..." : "Save Check-in"}
          </Button>
        </div>
      </div>

      {/* AI Reflection Suggestion */}
      <div className="card-apple space-y-4 bg-accent/5 border border-accent/20">
        <div className="flex items-start gap-3">
          <Sparkles className="text-accent mt-1 flex-shrink-0" size={20} />
          <div>
            <h3 className="font-semibold">AI Reflection</h3>
            <p className="text-sm text-muted-foreground mt-1">
              After saving your check-in, you can request AI analysis and feedback on your progress.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
