"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CountrySelector } from "@/components/country-selector"
import { TopicSelector } from "@/components/topic-selector"
import { IndicatorSelector } from "@/components/indicator-selector"
import { DataChart } from "@/components/data-chart"
import { DataTable } from "@/components/data-table"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface Country {
  id: string
  name: string
  iso2Code: string
  region: { value: string; id: string }
}

export interface Topic {
  id: string
  value: string
  sourceNote: string
}

export interface Indicator {
  id: string
  name: string
  sourceNote: string
}

export interface DataPoint {
  country: string
  indicator: string
  year: number
  value: number
}

export default function WorldBankExplorer() {
  const currentYear = new Date().getFullYear()
  const [countries, setCountries] = useState<Country[]>([])
  const [selectedCountries, setSelectedCountries] = useState<Country[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null)
  const [indicators, setIndicators] = useState<Indicator[]>([])
  const [selectedIndicators, setSelectedIndicators] = useState<Indicator[]>([])
  const [chartData, setChartData] = useState<DataPoint[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [countriesLoading, setCountriesLoading] = useState<boolean>(true)
  const [isChartVisible, setIsChartVisible] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<string>("selection")
  const [error, setError] = useState<string | null>(null)
  const [startYear, setStartYear] = useState<number>(currentYear - 20)
  const [endYear, setEndYear] = useState<number>(currentYear)
  const [yearRangeError, setYearRangeError] = useState<string | null>(null)

  // Fetch countries using our server-side API route
  useEffect(() => {
    const fetchCountries = async () => {
      setCountriesLoading(true)
      setError(null)

      try {
        const response = await fetch("/api/countries")

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `Server responded with status: ${response.status}`)
        }

        const data = await response.json()

        if (Array.isArray(data) && data.length > 0) {
          console.log(`Fetched ${data.length} countries successfully`)
          setCountries(data)
        } else {
          throw new Error("No countries returned from API")
        }
      } catch (err) {
        console.error("Error fetching countries:", err)
        setError(`Failed to load countries: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setCountriesLoading(false)
      }
    }

    fetchCountries()
  }, [])

  // Fetch topics using our server-side API route
  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const response = await fetch("/api/topics")

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `Server responded with status: ${response.status}`)
        }

        const data = await response.json()

        if (Array.isArray(data) && data.length > 0) {
          setTopics(data)
        } else {
          console.error("No topics returned from API")
        }
      } catch (error) {
        console.error("Error fetching topics:", error)
      }
    }

    fetchTopics()
  }, [])

  // Fetch indicators when topic changes using our server-side API route
  useEffect(() => {
    const fetchIndicators = async () => {
      if (!selectedTopic) {
        setIndicators([])
        return
      }

      try {
        setLoading(true)
        console.log(`Fetching indicators for topic: ${selectedTopic.value} (ID: ${selectedTopic.id})`)

        const response = await fetch(`/api/indicators/${selectedTopic.id}`)

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || `Server responded with status: ${response.status}`)
        }

        const data = await response.json()

        if (Array.isArray(data)) {
          console.log(`Successfully fetched ${data.length} indicators for topic ${selectedTopic.id}`)

          // Sort indicators alphabetically by name for better usability
          const sortedIndicators = [...data].sort((a, b) => a.name.localeCompare(b.name))
          setIndicators(sortedIndicators)
        } else {
          console.error("Invalid indicators response format:", data)
          setIndicators([])
        }
      } catch (error) {
        console.error("Error fetching indicators:", error)
        setIndicators([])
      } finally {
        setLoading(false)
      }
    }

    fetchIndicators()
    setSelectedIndicators([])
  }, [selectedTopic])

  // Validate year range
  const validateYearRange = (): boolean => {
    if (startYear > endYear) {
      setYearRangeError("Start year must be less than or equal to end year")
      return false
    }

    if (startYear < 1960) {
      setYearRangeError("Start year must be 1960 or later (earliest World Bank data)")
      return false
    }

    if (endYear > currentYear) {
      setYearRangeError(`End year cannot be in the future (max: ${currentYear})`)
      return false
    }

    setYearRangeError(null)
    return true
  }

  const handleStartYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(e.target.value)
    if (!isNaN(value)) {
      setStartYear(value)
    }
  }

  const handleEndYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(e.target.value)
    if (!isNaN(value)) {
      setEndYear(value)
    }
  }

  const handleGenerateChart = async () => {
    if (selectedCountries.length === 0 || selectedIndicators.length === 0) {
      alert("Please select at least one country and one indicator")
      return
    }

    if (!validateYearRange()) {
      return
    }

    setLoading(true)
    setChartData([])

    try {
      const countryIds = selectedCountries.map((country) => country.id).join(";")
      const allData: DataPoint[] = []

      for (const indicator of selectedIndicators) {
        try {
          const params = new URLSearchParams({
            countries: countryIds,
            indicator: indicator.id,
            startYear: startYear.toString(),
            endYear: endYear.toString(),
          })

          const response = await fetch(`/api/data?${params}`)

          if (!response.ok) {
            const errorData = await response.json()
            throw new Error(errorData.error || `Server responded with status: ${response.status}`)
          }

          const data = await response.json()

          if (Array.isArray(data)) {
            // Add the indicator name to each data point
            const formattedData = data.map((item) => ({
              ...item,
              indicator: indicator.name,
            }))

            console.log(`Processed ${formattedData.length} data points for ${indicator.name}`)
            allData.push(...formattedData)
          } else {
            console.warn(`No valid data returned for indicator ${indicator.id}`)
          }
        } catch (error) {
          console.error(`Error fetching data for indicator ${indicator.id}:`, error)
        }
      }

      console.log(`Total data points: ${allData.length}`)
      setChartData(allData)

      if (allData.length > 0) {
        setIsChartVisible(true)
        setActiveTab("chart")
      } else {
        alert(
          "No data available for the selected countries and indicators. Try selecting different options or adjusting the year range.",
        )
      }
    } catch (error) {
      console.error("Error in chart generation:", error)
      alert("An error occurred while generating the chart. Please check the console for details.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>World Bank Data Explorer</CardTitle>
        <CardDescription>Select countries, a topic, and indicators to visualize World Bank data</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="selection">Selection</TabsTrigger>
            <TabsTrigger value="chart" disabled={!isChartVisible}>
              Chart
            </TabsTrigger>
            <TabsTrigger value="table" disabled={!isChartVisible}>
              Table
            </TabsTrigger>
          </TabsList>
          <TabsContent value="selection">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium mb-2">Countries</h3>
                {countriesLoading ? (
                  <div className="flex items-center space-x-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Loading countries...</span>
                  </div>
                ) : (
                  <CountrySelector
                    countries={countries}
                    selectedCountries={selectedCountries}
                    setSelectedCountries={setSelectedCountries}
                  />
                )}
              </div>

              <div>
                <h3 className="text-lg font-medium mb-2">Topic</h3>
                <TopicSelector topics={topics} selectedTopic={selectedTopic} setSelectedTopic={setSelectedTopic} />
              </div>

              {selectedTopic && (
                <div>
                  <h3 className="text-lg font-medium mb-2">Indicators</h3>
                  <IndicatorSelector
                    indicators={indicators}
                    selectedIndicators={selectedIndicators}
                    setSelectedIndicators={setSelectedIndicators}
                    loading={loading}
                  />
                </div>
              )}

              <div>
                <h3 className="text-lg font-medium mb-2">Year Range</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startYear">Start Year</Label>
                    <Input
                      id="startYear"
                      type="number"
                      min="1960"
                      max={endYear}
                      value={startYear}
                      onChange={handleStartYearChange}
                      onBlur={validateYearRange}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endYear">End Year</Label>
                    <Input
                      id="endYear"
                      type="number"
                      min={startYear}
                      max={currentYear}
                      value={endYear}
                      onChange={handleEndYearChange}
                      onBlur={validateYearRange}
                    />
                  </div>
                </div>
                {yearRangeError && <p className="text-sm text-red-500 mt-2">{yearRangeError}</p>}
                <p className="text-xs text-muted-foreground mt-2">
                  World Bank data is available from 1960 to {currentYear}. Selecting a narrower range may improve chart
                  readability.
                </p>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="chart">
            {chartData.length > 0 ? (
              <DataChart
                data={chartData}
                topic={selectedTopic ? selectedTopic.value : "World Bank Data Visualization"}
              />
            ) : (
              <div className="text-center py-8">No data available</div>
            )}
          </TabsContent>
          <TabsContent value="table">
            {chartData.length > 0 ? (
              <DataTable
                data={chartData}
                topic={selectedTopic ? selectedTopic.value : "World Bank Data Visualization"}
              />
            ) : (
              <div className="text-center py-8">No data available</div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between">
        <div className="text-sm text-muted-foreground">
          {selectedCountries.length} countries and {selectedIndicators.length} indicators selected
          {startYear && endYear && ` • Years: ${startYear}-${endYear}`}
        </div>
        <Button
          onClick={handleGenerateChart}
          disabled={loading || selectedCountries.length === 0 || selectedIndicators.length === 0}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </>
          ) : (
            "Generate Chart"
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
