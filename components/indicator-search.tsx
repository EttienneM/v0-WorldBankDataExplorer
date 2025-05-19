"use client"

import { useState, useEffect } from "react"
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
  const [selectedResultsMap, setSelectedResultsMap] = useState<Record<string, SearchResult>>({})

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

  // Update selected results map when selectedIndicators changes
  useEffect(() => {
    // Create a map of selected indicators for efficient lookup
    const newSelectedMap: Record<string, SearchResult> = {}

    selectedIndicators.forEach((indicator) => {
      // If we already have this indicator in our map, keep it
      if (selectedResultsMap[indicator.id]) {
        newSelectedMap[indicator.id] = selectedResultsMap[indicator.id]
        return
      }

      // Otherwise create a new entry
      newSelectedMap[indicator.id] = {
        id: indicator.id,
        name: indicator.name,
        description: indicator.description || "",
        topicName: "Selected Indicator",
        topicDescription: "",
        selected: true,
      }
    })

    setSelectedResultsMap(newSelectedMap)

    // Update search results to reflect current selection state
    // but only if we have search results
    if (searchResults.length > 0) {
      const selectedIds = new Set(selectedIndicators.map((ind) => ind.id))

      setSearchResults((prevResults) =>
        prevResults.map((result) => ({
          ...result,
          selected: selectedIds.has(result.id),
        })),
      )
    }
  }, [selectedIndicators]) // Don't include searchResults in dependencies

  const searchData = async () => {
    if (topics.length === 0) return

    // First, clear existing search results and set loading state
    setSearchResults([])
    setLoading(true)

    // Small delay to ensure the UI updates before continuing
    // This helps ensure the previous results are visibly cleared
    await new Promise((resolve) => setTimeout(resolve, 50))

    // Create a new array for search results
    const results: SearchResult[] = []

    // Get the set of selected indicator IDs for efficient lookup
    const selectedIds = new Set(selectedIndicators.map((ind) => ind.id))

    // If search query is empty, show a sample of indicators (first 100)
    if (!searchQuery.trim()) {
      let sampleCount = 0
      const maxSamples = 100

      // Get a sample of indicators across topics
      for (const topic of topics) {
        for (const indicator of topic.indicators) {
          if (sampleCount >= maxSamples) break

          results.push({
            ...indicator,
            topicName: topic.name,
            topicDescription: topic.description,
            selected: selectedIds.has(indicator.id),
          })

          sampleCount++
        }
        if (sampleCount >= maxSamples) break
      }

      // Set the new search results
      setSearchResults(results)
      setLoading(false)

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
          results.push({
            ...indicator,
            topicName: topic.name,
            topicDescription: topic.description,
            selected: selectedIds.has(indicator.id),
          })
        }
      })
    })

    // Set the new search results
    setSearchResults(results)
    setLoading(false)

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
    // Get current selection state
    const isCurrentlySelected = result.selected

    // Update this specific result in search results
    setSearchResults((prev) => prev.map((r) => (r.id === result.id ? { ...r, selected: !isCurrentlySelected } : r)))

    // Update the selected results map
    if (isCurrentlySelected) {
      // Remove from selected
      const newMap = { ...selectedResultsMap }
      delete newMap[result.id]
      setSelectedResultsMap(newMap)
    } else {
      // Add to selected
      setSelectedResultsMap((prev) => ({
        ...prev,
        [result.id]: { ...result, selected: true },
      }))
    }

    // Notify parent component of selection change
    const updatedIndicators = isCurrentlySelected
      ? selectedIndicators.filter((ind) => ind.id !== result.id)
      : [...selectedIndicators, { id: result.id, name: result.name, description: result.description }]

    onIndicatorsSelected(updatedIndicators)
  }

  const removeSelectedIndicator = (id: string) => {
    // Update search results if this indicator is in the current results
    setSearchResults((prev) => prev.map((r) => (r.id === id ? { ...r, selected: false } : r)))

    // Remove from selected results map
    const newMap = { ...selectedResultsMap }
    delete newMap[id]
    setSelectedResultsMap(newMap)

    // Notify parent component
    const updatedIndicators = selectedIndicators.filter((ind) => ind.id !== id)
    onIndicatorsSelected(updatedIndicators)
  }

  // Convert the selected results map to an array for rendering
  const selectedResultsArray = Object.values(selectedResultsMap)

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
      {selectedResultsArray.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-medium">Selected Indicators ({selectedResultsArray.length})</h3>
          <div className="flex flex-wrap gap-2">
            {selectedResultsArray.map((result) => (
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
