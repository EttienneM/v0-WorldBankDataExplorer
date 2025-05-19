"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { X, Loader2, Search } from "lucide-react"
import { toast } from "@/hooks/use-toast"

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

interface SearchResult extends Indicator {
  topicName: string
  topicDescription: string
  selected: boolean
}

interface IndicatorSearchProps {
  onIndicatorsSelected: (indicators: Indicator[]) => void
  selectedIndicators: Indicator[]
}

export function IndicatorSearch({ onIndicatorsSelected, selectedIndicators }: IndicatorSearchProps) {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [selectedResults, setSelectedResults] = useState<SearchResult[]>([])

  // Use a ref to track if we're currently performing a search
  const isSearching = useRef(false)

  // Load the topics and indicators data from the JSON file
  useEffect(() => {
    const fetchData = async () => {
      try {
        setDataLoading(true)
        const response = await fetch(
          "https://raw.githubusercontent.com/EttienneM/WorldBankDictionary/refs/heads/main/world-bank-topics-indicators.json",
        )

        if (!response.ok) {
          throw new Error(`Failed to fetch data: ${response.status}`)
        }

        const data = await response.json()
        setTopics(data)
        console.log(`Loaded ${data.length} topics with indicators`)
      } catch (error) {
        console.error("Error loading indicator data:", error)
        toast({
          title: "Error loading data",
          description: "Failed to load indicators. Please try again later.",
          variant: "destructive",
        })
      } finally {
        setDataLoading(false)
      }
    }

    fetchData()
  }, [])

  // Update selected results when selectedIndicators changes
  useEffect(() => {
    // Skip this effect if we're in the middle of a search operation
    if (isSearching.current) return

    if (selectedIndicators.length > 0) {
      const selectedIds = new Set(selectedIndicators.map((ind) => ind.id))

      // Map existing search results to update selected state
      setSearchResults((prev) =>
        prev.map((result) => ({
          ...result,
          selected: selectedIds.has(result.id),
        })),
      )

      // Create selected results from selectedIndicators
      const newSelectedResults = selectedIndicators.map((indicator) => {
        const existingResult = searchResults.find((r) => r.id === indicator.id)
        if (existingResult) {
          return {
            ...existingResult,
            selected: true,
          }
        }

        // Create a new result object if not found in search results
        return {
          id: indicator.id,
          name: indicator.name,
          description: indicator.description || "",
          topicName: "Selected Indicator",
          topicDescription: "",
          selected: true,
        }
      })

      setSelectedResults(newSelectedResults)
    } else {
      setSelectedResults([])
    }
  }, [selectedIndicators, searchResults])

  const searchData = async () => {
    if (topics.length === 0) return

    // Set the searching flag to true
    isSearching.current = true

    // Clear previous search results
    setSearchResults([])
    setLoading(true)

    // Small delay to ensure state updates properly
    await new Promise((resolve) => setTimeout(resolve, 10))

    const results: SearchResult[] = []

    // If search query is empty, show a sample of indicators (first 100)
    if (!searchQuery.trim()) {
      let sampleCount = 0
      const maxSamples = 100

      // Get a sample of indicators across topics
      for (const topic of topics) {
        for (const indicator of topic.indicators) {
          if (sampleCount >= maxSamples) break

          // Check if this indicator is already selected
          const isSelected = selectedIndicators.some((i) => i.id === indicator.id)

          results.push({
            ...indicator,
            topicName: topic.name,
            topicDescription: topic.description,
            selected: isSelected,
          })

          sampleCount++
        }
        if (sampleCount >= maxSamples) break
      }

      setSearchResults(results)
      setLoading(false)

      // Reset the searching flag
      isSearching.current = false

      toast({
        title: "Showing sample indicators",
        description: `Displaying ${results.length} sample indicators. Enter search terms for more specific results.`,
      })

      return
    }

    const query = searchQuery.toLowerCase().trim()

    // Search through all topics and indicators
    topics.forEach((topic) => {
      // Check each indicator
      topic.indicators.forEach((indicator) => {
        if (
          indicator.name.toLowerCase().includes(query) ||
          indicator.description.toLowerCase().includes(query) ||
          indicator.id.toLowerCase().includes(query) ||
          topic.name.toLowerCase().includes(query)
        ) {
          // Check if this indicator is already selected
          const isSelected = selectedIndicators.some((i) => i.id === indicator.id)

          results.push({
            ...indicator,
            topicName: topic.name,
            topicDescription: topic.description,
            selected: isSelected,
          })
        }
      })
    })

    setSearchResults(results)
    setLoading(false)

    // Reset the searching flag
    isSearching.current = false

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

  const toggleIndicatorSelection = (result: SearchResult) => {
    // Update the search results
    const updatedResults = searchResults.map((r) => (r.id === result.id ? { ...r, selected: !r.selected } : r))
    setSearchResults(updatedResults)

    // Update the selected results
    const isCurrentlySelected = result.selected

    if (isCurrentlySelected) {
      // Remove from selected
      setSelectedResults((prev) => prev.filter((r) => r.id !== result.id))
    } else {
      // Add to selected
      setSelectedResults((prev) => [...prev, { ...result, selected: true }])
    }

    // Notify parent component of selection change
    const selectedIndicators = updatedResults
      .filter((r) => r.selected)
      .map(({ id, name, description }) => ({ id, name, description }))

    onIndicatorsSelected(selectedIndicators)
  }

  const removeSelectedIndicator = (id: string) => {
    // Update search results
    setSearchResults((prev) => prev.map((r) => (r.id === id ? { ...r, selected: false } : r)))

    // Remove from selected results
    setSelectedResults((prev) => prev.filter((r) => r.id !== id))

    // Notify parent component
    const updatedIndicators = selectedResults
      .filter((r) => r.id !== id)
      .map(({ id, name, description }) => ({ id, name, description }))

    onIndicatorsSelected(updatedIndicators)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h3 className="text-lg font-medium">Search Indicators</h3>
        <div className="flex gap-2">
          <Input
            placeholder="Search for indicators by name, description, or topic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !dataLoading && !loading) {
                searchData()
              }
            }}
            disabled={dataLoading}
          />
          <Button onClick={searchData} disabled={loading || dataLoading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Search
              </>
            )}
          </Button>
        </div>

        {dataLoading && (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            <span>Loading indicator database...</span>
          </div>
        )}
      </div>

      {/* Selected indicators */}
      {selectedResults.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Selected Indicators ({selectedResults.length})</h3>
          <div className="flex flex-wrap gap-2">
            {selectedResults.map((result) => (
              <Badge key={result.id} variant="secondary" className="flex items-center gap-1">
                <span className="line-clamp-1 max-w-[300px]">{result.name}</span>
                <X
                  className="h-3 w-3 cursor-pointer flex-shrink-0"
                  onClick={() => removeSelectedIndicator(result.id)}
                />
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Search results */}
      {searchResults.length > 0 && (
        <div className="border rounded-md">
          <div className="bg-muted px-4 py-2 border-b">
            <h3 className="font-medium">Search Results ({searchResults.length})</h3>
          </div>
          <ScrollArea className="h-[400px]">
            <div className="p-4 space-y-4">
              {searchResults.map((result) => (
                <div key={result.id} className="pb-4 border-b last:border-0 last:pb-0 flex gap-3">
                  <Checkbox
                    id={`indicator-${result.id}`}
                    checked={result.selected}
                    onCheckedChange={() => toggleIndicatorSelection(result)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <label htmlFor={`indicator-${result.id}`} className="font-medium cursor-pointer hover:underline">
                      {result.name}
                    </label>
                    <div className="text-xs text-muted-foreground mb-1">ID: {result.id}</div>
                    <div className="text-sm text-muted-foreground mb-1">
                      <span className="font-medium">Topic:</span> {result.topicName}
                    </div>
                    {result.description && (
                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium">Description:</span> {result.description}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
