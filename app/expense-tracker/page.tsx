"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getForexRate } from "@/lib/actions/get-forex-rate";
import {
  saveExpense,
  getExpenses,
  setHomeCurrency,
  getHomeCurrency,
} from "@/lib/actions/expense-actions";
import { Plus, Loader, Trash2 } from "lucide-react";

const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "INR",
  "AUD",
  "CAD",
  "SGD",
  "HKD",
  "AED",
  "THB",
  "MYR",
];

const TAGS = ["Food", "Travel", "Gifts", "Miscellaneous"];

const COMMON_LOCATIONS = [
  "Bangalore",
  "Mumbai",
  "Delhi",
  "Dubai",
  "Singapore",
  "Bangkok",
  "London",
  "Paris",
  "New York",
  "Los Angeles",
];

export default function ExpenseTracker() {
  const [activeTab, setActiveTab] = useState("home");
  const [homeCurrency, setHomeCurrencyState] = useState("USD");
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Expense form state
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    description: "",
    amount: "",
    currency: "USD",
    tag: "Food",
    location: "",
    transactionDate: new Date().toISOString().slice(0, 16),
  });

  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [amountInHome, setAmountInHome] = useState(0);
  const [forexLoading, setForexLoading] = useState(false);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const currency = await getHomeCurrency();
        setHomeCurrencyState(currency);
        const expenseList = await getExpenses();
        setExpenses(expenseList);
      } catch (err) {
        setError("Failed to load data");
      }
    };
    loadData();
  }, []);

  // Handle currency change
  const handleCurrencyChange = async (currency: string) => {
    setHomeCurrencyState(currency);
    try {
      await setHomeCurrency(currency);
    } catch (err) {
      setError("Failed to save home currency");
    }
  };

  // Calculate forex conversion
  useEffect(() => {
    const convertCurrency = async () => {
      if (!expenseForm.amount || expenseForm.currency === homeCurrency) {
        setAmountInHome(parseFloat(expenseForm.amount) || 0);
        return;
      }

      setForexLoading(true);
      try {
        const result = await getForexRate(expenseForm.currency, homeCurrency);
        const converted = parseFloat(expenseForm.amount) * result.rate;
        setAmountInHome(converted);
      } catch (err) {
        setError("Failed to fetch exchange rate");
      } finally {
        setForexLoading(false);
      }
    };

    convertCurrency();
  }, [expenseForm.amount, expenseForm.currency, homeCurrency]);

  // Location suggestions
  const handleLocationChange = (value: string) => {
    setExpenseForm({ ...expenseForm, location: value });
    if (value.trim()) {
      const suggestions = COMMON_LOCATIONS.filter((loc) =>
        loc.toLowerCase().includes(value.toLowerCase())
      );
      setLocationSuggestions(suggestions);
      setShowLocationSuggestions(true);
    } else {
      setLocationSuggestions([]);
    }
  };

  // Submit expense
  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !expenseForm.title ||
      !expenseForm.amount ||
      !expenseForm.currency
    ) {
      setError("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const newExpense = await saveExpense({
        title: expenseForm.title,
        description: expenseForm.description,
        amount: parseFloat(expenseForm.amount),
        currency: expenseForm.currency,
        amountInHomeCurrency: amountInHome,
        tag: expenseForm.tag,
        location: expenseForm.location,
        transactionDate: expenseForm.transactionDate,
      });

      setExpenses([newExpense, ...expenses]);
      setExpenseForm({
        title: "",
        description: "",
        amount: "",
        currency: "USD",
        tag: "Food",
        location: "",
        transactionDate: new Date().toISOString().slice(0, 16),
      });
      setAmountInHome(0);
      setError(null);
    } catch (err) {
      setError("Failed to save expense");
    } finally {
      setLoading(false);
    }
  };

  // Summary calculations
  const totalByTag = useMemo(() => {
    const summary: Record<string, number> = {};
    expenses.forEach((exp) => {
      summary[exp.tag] = (summary[exp.tag] || 0) + exp.amountInHomeCurrency;
    });
    return summary;
  }, [expenses]);

  const totalExpenses = useMemo(() => {
    return expenses.reduce((sum, exp) => sum + exp.amountInHomeCurrency, 0);
  }, [expenses]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <h1 className="text-4xl font-extrabold text-slate-800">Expense Tracker</h1>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 bg-gradient-to-r from-purple-100 to-pink-100 border border-purple-200">
            <TabsTrigger value="home" className="text-lg data-[state=active]:bg-white data-[state=active]:text-purple-700">
              Home
            </TabsTrigger>
            <TabsTrigger value="add" className="text-lg data-[state=active]:bg-white data-[state=active]:text-purple-700">
              Add Expense
            </TabsTrigger>
            <TabsTrigger value="summary" className="text-lg data-[state=active]:bg-white data-[state=active]:text-purple-700">
              Summary
            </TabsTrigger>
          </TabsList>

          {/* Home Tab */}
          <TabsContent value="home" className="space-y-6">
            <Card className="border border-purple-200">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
                <h2 className="text-2xl font-semibold text-slate-800">Home Currency</h2>
              </CardHeader>
              <CardContent className="space-y-4 bg-blue-50 pt-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Select your home currency
                  </label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                    {CURRENCIES.map((curr) => (
                      <button
                        key={curr}
                        onClick={() => handleCurrencyChange(curr)}
                        className={`px-3 py-2 rounded-md font-medium transition ${
                          homeCurrency === curr
                            ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                            : "bg-purple-100 text-slate-700 hover:bg-purple-200"
                        }`}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-purple-200">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
                <h2 className="text-2xl font-semibold text-slate-800">Recent Expenses</h2>
              </CardHeader>
              <CardContent className="bg-blue-50 pt-6">
                {expenses.length === 0 ? (
                  <p className="text-slate-600">No expenses yet.</p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {expenses.slice(0, 10).map((exp) => (
                      <div
                        key={exp.id}
                        className="flex justify-between items-start p-3 bg-white rounded-md border border-purple-200"
                      >
                        <div>
                          <p className="font-medium text-slate-800">{exp.title}</p>
                          <p className="text-sm text-slate-600">{exp.tag}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(exp.transactionDate).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-purple-700">
                            {homeCurrency} {exp.amountInHomeCurrency.toFixed(2)}
                          </p>
                          <p className="text-xs text-slate-600">
                            {exp.currency} {exp.amount.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Add Expense Tab */}
          <TabsContent value="add">
            <Card className="border border-purple-200">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
                <h2 className="text-2xl font-semibold text-slate-800">Add New Expense</h2>
              </CardHeader>
              <CardContent className="bg-blue-50 pt-6">
                <form onSubmit={handleSubmitExpense} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={expenseForm.title}
                        onChange={(e) =>
                          setExpenseForm({
                            ...expenseForm,
                            title: e.target.value,
                          })
                        }
                        placeholder="e.g., Hotel booking"
                        className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Category *
                      </label>
                      <select
                        value={expenseForm.tag}
                        onChange={(e) =>
                          setExpenseForm({ ...expenseForm, tag: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                      >
                        {TAGS.map((tag) => (
                          <option key={tag} value={tag}>
                            {tag}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={expenseForm.description}
                      onChange={(e) =>
                        setExpenseForm({
                          ...expenseForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Additional details"
                      rows={2}
                      className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                    />
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Amount *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={expenseForm.amount}
                        onChange={(e) =>
                          setExpenseForm({
                            ...expenseForm,
                            amount: e.target.value,
                          })
                        }
                        placeholder="0.00"
                        className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Currency *
                      </label>
                      <select
                        value={expenseForm.currency}
                        onChange={(e) =>
                          setExpenseForm({
                            ...expenseForm,
                            currency: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                      >
                        {CURRENCIES.map((curr) => (
                          <option key={curr} value={curr}>
                            {curr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        In {homeCurrency}
                      </label>
                      <div className="flex items-center px-3 py-2 border border-purple-200 rounded-md bg-gradient-to-r from-purple-50 to-pink-50">
                        {forexLoading ? (
                          <Loader className="h-5 w-5 animate-spin text-purple-500" />
                        ) : (
                          <span className="font-semibold text-purple-700">
                            {amountInHome.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={expenseForm.location}
                      onChange={(e) => handleLocationChange(e.target.value)}
                      onFocus={() =>
                        expenseForm.location &&
                        setShowLocationSuggestions(true)
                      }
                      onBlur={() =>
                        setTimeout(() => setShowLocationSuggestions(false), 200)
                      }
                      placeholder="e.g., Dubai"
                      className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                    />
                    {showLocationSuggestions &&
                      locationSuggestions.length > 0 && (
                        <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-purple-200 rounded-md shadow-lg max-h-40 overflow-y-auto">
                          {locationSuggestions.map((loc) => (
                            <button
                              key={loc}
                              type="button"
                              onClick={() => {
                                setExpenseForm({
                                  ...expenseForm,
                                  location: loc,
                                });
                                setShowLocationSuggestions(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-purple-50 focus:bg-purple-50 focus:outline-none text-slate-700"
                            >
                              {loc}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={expenseForm.transactionDate}
                      onChange={(e) =>
                        setExpenseForm({
                          ...expenseForm,
                          transactionDate: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-purple-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-slate-700"
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                  >
                    {loading ? (
                      <>
                        <Loader className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Expense
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Summary Tab */}
          <TabsContent value="summary">
            <Card className="border border-purple-200">
              <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50">
                <h2 className="text-2xl font-semibold text-slate-800">Expense Summary</h2>
              </CardHeader>
              <CardContent className="bg-blue-50 pt-6 space-y-6">
                <div className="bg-gradient-to-r from-purple-100 to-pink-100 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm text-purple-700 font-medium">Total Expenses</p>
                  <p className="text-3xl font-bold text-purple-900">
                    {homeCurrency} {totalExpenses.toFixed(2)}
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">By Category</h3>
                  <div className="space-y-3">
                    {Object.entries(totalByTag).map(([tag, amount]) => (
                      <div
                        key={tag}
                        className="flex justify-between items-center p-3 bg-white rounded-md border border-purple-200"
                      >
                        <span className="font-medium text-slate-800">{tag}</span>
                        <span className="font-bold text-purple-700">
                          {homeCurrency} {(amount as number).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">All Expenses</h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {expenses.length === 0 ? (
                      <p className="text-slate-600">No expenses recorded.</p>
                    ) : (
                      expenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="flex justify-between items-start p-3 bg-white rounded-md border border-purple-200"
                        >
                          <div>
                            <p className="font-medium text-slate-800">{exp.title}</p>
                            <p className="text-sm text-slate-600">
                              {exp.tag}
                              {exp.location && ` • ${exp.location}`}
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(exp.transactionDate).toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-purple-700">
                              {homeCurrency}{" "}
                              {exp.amountInHomeCurrency.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-600">
                              {exp.currency} {exp.amount.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
