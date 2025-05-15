"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Download, Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"

interface Topic {
  id: string
  name: string
  description: string
  indicators: Indicator[]
}

interface Indicator {
  id: string
  name: string
  description: string
}

interface SearchResult {
  topicName: string
  topicDescription: string
  indicatorName: string
  indicatorDescription: string
}

export function JsonDownloader() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [totalTopics, setTotalTopics] = useState(0)
  const [completedTopics, setCompletedTopics] = useState(0)
  const [statusMessage, setStatusMessage] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const fetchAllData = async () => {
    setLoading(true)
    setProgress(0)
    setCompletedTopics(0)
    setStatusMessage("Fetching topics...")

    try {
      // Step 1: Fetch all topics
      const topicsResponse = await fetch("/api/topics")
      if (!topicsResponse.ok) {
        throw new Error(`Failed to fetch topics: ${topicsResponse.status}`)
      }

      const topicsData = await topicsResponse.json()

      // Format topics with the structure we want
      const formattedTopics: Topic[] = topicsData.map((topic: any) => ({
        id: topic.id,
        name: topic.value,
        description: topic.sourceNote || "",
        indicators: [],
      }))

      setTotalTopics(formattedTopics.length)
      setStatusMessage(`Found ${formattedTopics.length} topics. Fetching indicators...`)

      // Step 2: Fetch indicators for all topics in parallel
      const topicsWithIndicators = await Promise.all(
        formattedTopics.map(async (topic, index) => {
          try {
            setStatusMessage(`Fetching indicators for topic: ${topic.name} (${index + 1}/${formattedTopics.length})`)

            const indicatorsResponse = await fetch(`/api/indicators/${topic.id}`)
            if (!indicatorsResponse.ok) {
              console.error(`Failed to fetch indicators for topic ${topic.id}: ${indicatorsResponse.status}`)
              return topic
            }

            const indicatorsData = await indicatorsResponse.json()

            // Format indicators
            const formattedIndicators: Indicator[] = indicatorsData.map((indicator: any) => {
              const formattedIndicator = {
                id: indicator.id,
                name: indicator.name,
                description: indicator.sourceNote || "",
              }

              // Log each completed indicator
              console.log(`Processed indicator: ${formattedIndicator.name} (Topic: ${topic.name})`)

              return formattedIndicator
            })

            // Update progress
            setCompletedTopics((prev) => prev + 1)
            setProgress(Math.round(((index + 1) / formattedTopics.length) * 100))

            return {
              ...topic,
              indicators: formattedIndicators,
            }
          } catch (error) {
            console.error(`Error processing topic ${topic.id}:`, error)
            return topic
          }
        }),
      )

      setTopics(topicsWithIndicators)
      setStatusMessage("All data fetched successfully!")
      toast({
        title: "Data fetched successfully",
        description: `Fetched ${topicsWithIndicators.length} topics with their indicators.`,
      })
    } catch (error) {
      console.error("Error fetching data:", error)
      setStatusMessage(`Error: ${error instanceof Error ? error.message : "Unknown error"}`)
      toast({
        title: "Error fetching data",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const downloadJson = () => {
    if (topics.length === 0) {
      toast({
        title: "No data to download",
        description: "Please fetch the data first.",
        variant: "destructive",
      })
      return
    }

    try {
      // Create a JSON blob
      const jsonString = JSON.stringify(topics, null, 2)
      const blob = new Blob([jsonString], { type: "application/json" })
      const url = URL.createObjectURL(blob)

      // Create download link
      const link = document.createElement("a")
      link.href = url
      link.download = "world-bank-topics-indicators.json"
      document.body.appendChild(link)
      link.click()

      // Clean up
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: "Download started",
        description: "Your JSON file is being downloaded.",
      })
    } catch (error) {
      console.error("Error downloading JSON:", error)
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    }
  }

  const searchData = () => {
    if (topics.length === 0) return

    setIsSearching(true)
    const results: SearchResult[] = []

    // If search query is empty, show all indicators
    if (!searchQuery.trim()) {
      topics.forEach((topic) => {
        topic.indicators.forEach((indicator) => {
          results.push({
            topicName: topic.name,
            topicDescription: topic.description,
            indicatorName: indicator.name,
            indicatorDescription: indicator.description,
          })
        })
      })

      // Limit results to prevent overwhelming the UI
      const limitedResults = results.slice(0, 100)
      setSearchResults(limitedResults)
      setIsSearching(false)

      toast({
        title: "Showing sample results",
        description: `Displaying first 100 of ${results.length} total indicators`,
      })
      return
    }

    const query = searchQuery.toLowerCase().trim()

    // Search through all topics and indicators
    topics.forEach((topic) => {
      // Check if topic matches
      const topicMatches = topic.name.toLowerCase().includes(query) || topic.description.toLowerCase().includes(query)

      // If topic matches, add all its indicators
      if (topicMatches) {
        topic.indicators.forEach((indicator) => {
          results.push({
            topicName: topic.name,
            topicDescription: topic.description,
            indicatorName: indicator.name,
            indicatorDescription: indicator.description,
          })
        })
      } else {
        // Otherwise, check each indicator
        topic.indicators.forEach((indicator) => {
          if (
            indicator.name.toLowerCase().includes(query) ||
            indicator.description.toLowerCase().includes(query) ||
            indicator.id.toLowerCase().includes(query)
          ) {
            results.push({
              topicName: topic.name,
              topicDescription: topic.description,
              indicatorName: indicator.name,
              indicatorDescription: indicator.description,
            })
          }
        })
      }
    })

    setSearchResults(results)
    setIsSearching(false)

    if (results.length === 0) {
      toast({
        title: "No results found",
        description: `No matches found for "${searchQuery}"`,
      })
    } else {
      toast({
        title: "Search completed",
        description: `Found ${results.length} matches for "${searchQuery}"`,
      })
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>World Bank Data Downloader</CardTitle>
        <CardDescription>
          Fetch and download all World Bank topics and indicators in a hierarchical JSON structure
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{statusMessage}</span>
              <span>
                {completedTopics} of {totalTopics} topics
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {topics.length > 0 && !loading && (
          <div className="rounded-md bg-muted p-4">
            <h3 className="font-medium mb-2">Data Summary</h3>
            <p className="text-sm text-muted-foreground">
              {topics.length} topics with a total of {topics.reduce((sum, topic) => sum + topic.indicators.length, 0)}{" "}
              indicators
            </p>
          </div>
        )}

        {/* Search section */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search topics and indicators..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && topics.length > 0) {
                  searchData()
                }
              }}
            />
            <Button
              onClick={searchData}
              disabled={loading || topics.length === 0 || isSearching || (searchQuery.trim() === "" && !topics.length)}
            >
              {isSearching ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : (
                "Search"
              )}
            </Button>
          </div>

          {/* Search results with enhanced display */}
          {searchResults.length > 0 && (
            <div className="border rounded-md">
              <div className="bg-muted px-4 py-2 border-b">
                <h3 className="font-medium">Search Results ({searchResults.length})</h3>
              </div>
              <ScrollArea className="h-[400px]">
                <div className="p-4 space-y-4">
                  {searchResults.map((result, index) => (
                    <div key={index} className="pb-4 border-b last:border-0 last:pb-0">
                      <div className="mb-1">
                        <span className="font-bold">{result.topicName}:</span>{" "}
                        <span className="font-bold">{result.indicatorName}</span>
                      </div>

                      {result.topicDescription && (
                        <div className="text-sm text-muted-foreground mb-1">
                          <span className="font-medium">Topic:</span> {result.topicDescription}
                        </div>
                      )}

                      {result.indicatorDescription && (
                        <div className="text-sm text-muted-foreground">
                          <span className="font-medium">Indicator:</span> {result.indicatorDescription}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={fetchAllData} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Fetching...
            </>
          ) : (
            "Fetch All Data"
          )}
        </Button>

        <Button onClick={downloadJson} disabled={loading || topics.length === 0}>
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
      </CardFooter>
    </Card>
  )
}
