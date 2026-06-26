"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Lock,
  UtensilsCrossed,
  MapPin,
  Settings,
  Languages,
  Plus,
  Trash2,
  Pencil,
  ChevronRight,
  LogOut,
  Check,
  X,
  AlertTriangle,
  Loader2,
  Search,
  Image as ImageIcon,
  Clock,
  Share2,
  Star,
  Megaphone,
  Phone,
  Images,
  ExternalLink,
  MessageCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import Image from "next/image";
import { useAutoSave } from "@/hooks/useAutoSave";

/* ─── Types ─────────────────────────────────────────── */

interface MenuItem {
  name: string;
  nameCn: string;
  nameEn: string;
  price: string;
  img: string | null;
  visible?: boolean;
}

interface MenuCategoryData {
  id: string;
  label: string;
  labelCn: string;
  labelEn: string;
  items: MenuItem[];
  visible?: boolean;
}

interface BranchData {
  name: string;
  nameCn: string;
  address: string;
  phone: string;
  waLink: string;
  mapsLink: string;
  mapEmbed: string;
}

interface SiteSettings {
  operatingHours: {
    open: string;
    close: string;
    lastOrder: string;
    timezone: string;
    days: string;
  };
  socialLinks: {
    instagram: string;
    facebook: string;
    whatsapp: string;
    whatsappDisplay: string;
    instagramHandle: string;
    facebookName: string;
  };
  heroSection: {
    heroLine1A: string;
    heroNonHalal: string;
    heroLine2A: string;
    heroBatam: string;
  };
  contactInfo: {
    location: string;
    type: string;
  };
}

type TranslationValue = { en: string; cn: string; id: string };
type TranslationsData = Record<string, TranslationValue>;

interface PromoItemData {
  id: string;
  src: string;
  alt: string;
  visible: boolean;
  order: number;
}

interface PromoPopupItemData {
  id: string;
  image: string;
  title: string;
  description: string;
  visible: boolean;
}

interface ReviewItemData {
  id: string;
  name: string;
  initials: string;
  color: string;
  stars: number;
  date: string;
  text: string;
  localGuide: boolean;
  visible: boolean;
  order: number;
}

type DataType = "menu" | "branches" | "settings" | "translations" | "gallery" | "promos" | "promoPopups" | "reviews";

/* ─── Color constants ───────────────────────────────── */
const GREEN = "#1B5E3B";
const GREEN_DARK = "#0F3D25";
const GOLD = "#C9A84C";
const RED = "#C3272B";
const BROWN = "#2C1810";
const CREAM = "#F5EFE6";

/* ─── API helpers ───────────────────────────────────── */

/**
 * Auth token storage.
 *
 * We use localStorage + Authorization: Bearer header instead of cookies
 * because HF Spaces subdomains (*.hf.space) have issues with secure cookies
 * in modern browsers (Chrome SameSite enforcement).
 *
 * The token is returned by POST /api/sfy-panel/login in the JSON body.
 */
const AUTH_TOKEN_KEY = "sfy_admin_token";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {}
}

function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {}
}

/** Build auth headers (Authorization: Bearer + Content-Type if needed). */
function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function apiLogin(password: string): Promise<{ success: boolean; error?: string; token?: string }> {
  const res = await fetch("/api/sfy-panel/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await res.json();
  // Store token in localStorage if login succeeded
  if (data.success && data.token) {
    setAuthToken(data.token);
  }
  return data;
}

async function apiLogout() {
  clearAuthToken();
  await fetch("/api/sfy-panel/login", { method: "DELETE" }).catch(() => {});
}

async function apiCheckAuth(): Promise<boolean> {
  const res = await fetch("/api/sfy-panel/check", { headers: authHeaders() });
  const data = await res.json();
  return data.authenticated as boolean;
}

async function apiGetData(type: DataType) {
  const res = await fetch(`/api/sfy-panel/data?type=${type}`, { headers: authHeaders() });
  const data = await res.json();
  return data.data;
}

async function apiSaveData(type: DataType, data: unknown) {
  const res = await fetch(`/api/sfy-panel/data?type=${type}`, {
    method: "PUT",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ data }),
  });
  return res.json();
}

/* ─── Toast component ───────────────────────────────── */
function Toast({
  message,
  type = "success",
  onClose,
}: {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`fixed top-4 right-4 z-[9999] flex items-center gap-2 px-5 py-3 rounded-lg shadow-xl text-white text-sm font-medium animate-in slide-in-from-top-2 duration-300 ${
        type === "success" ? "bg-[#1B5E3B]" : "bg-[#C3272B]"
      }`}
    >
      {type === "success" ? (
        <Check className="w-4 h-4" />
      ) : (
        <AlertTriangle className="w-4 h-4" />
      )}
      {message}
      <button onClick={onClose} className="ml-2 hover:opacity-70">
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

/* ─── Save status indicator ─────────────────────────── */

function SaveStatus({
  saving,
  hasChanges,
  lastSavedAt,
  error,
}: {
  saving: boolean;
  hasChanges: boolean;
  lastSavedAt: Date | null;
  error: string | null;
}) {
  if (error) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium shadow-sm">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>Save failed: {error}</span>
      </div>
    );
  }
  if (saving) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium shadow-sm">
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        <span>Saving...</span>
      </div>
    );
  }
  if (hasChanges) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium shadow-sm">
        <Pencil className="w-3.5 h-3.5 shrink-0" />
        <span>Editing... (auto-saves shortly)</span>
      </div>
    );
  }
  if (lastSavedAt) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-medium shadow-sm">
        <Check className="w-3.5 h-3.5 shrink-0" />
        <span>Auto-saved {lastSavedAt.toLocaleTimeString()}</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-gray-500 text-xs font-medium shadow-sm">
      <Check className="w-3.5 h-3.5 shrink-0" />
      <span>All changes saved</span>
    </div>
  );
}

/* ─── Login Screen ──────────────────────────────────── */

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await apiLogin(password);
      if (result.success) {
        onLogin();
      } else {
        setError(result.error || "Invalid password");
      }
    } catch {
      setError("Connection error");
    }
    setLoading(false);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: GREEN_DARK }}
    >
      <div className="w-full max-w-sm">
        <Card className="p-8 shadow-2xl border-0 overflow-hidden relative">
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: GOLD }}
          />
          <div className="text-center mb-8">
            <div className="relative w-28 h-20 mx-auto mb-4">
              <Image
                src="/images/logo_new.webp"
                alt="Si Fang Yuan"
                fill
                className="object-contain"
              />
            </div>
            <h1 className="text-2xl font-black" style={{ color: GREEN }}>
              Si Fang Yuan 四方缘
            </h1>
            <p className="text-sm mt-1" style={{ color: GOLD }}>
              Admin Dashboard
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              Restaurant Management System
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  autoFocus
                />
              </div>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full text-white font-semibold h-11"
              style={{ backgroundColor: GREEN }}
              disabled={loading || !password}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Lock className="w-4 h-4 mr-2" />
              )}
              Login
            </Button>
          </form>

          <Separator className="my-6" />

          <div className="text-center">
            <p className="text-xs text-gray-400">
              Protected admin area · Si Fang Yuan
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ─── Menu Management ───────────────────────────────── */

function MenuManager() {
  const [menuData, setMenuData] = useState<MenuCategoryData[]>([]);
  const [selectedCatIdx, setSelectedCatIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Auto-save: watches menuData and PUTs to server after a short debounce.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave(
    menuData,
    (data) => apiSaveData("menu", data),
    {
      enabled: !loading && menuData.length > 0,
      delay: 1500,
      onSuccess: () => setToast({ message: "Menu auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  // Dialog states
  const [showItemDialog, setShowItemDialog] = useState(false);
  const [showCatDialog, setShowCatDialog] = useState(false);
  const [editingItemIdx, setEditingItemIdx] = useState<number | null>(null);
  const [editingCatIdx, setEditingCatIdx] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imageVersion, setImageVersion] = useState(0); // cache-buster for image preview

  // DnD sensors for menu items
  const menuSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleMenuDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setMenuData(prev => {
      const newMenu = [...prev];
      const cat = newMenu[selectedCatIdx];
      if (!cat) return prev;
      const items = cat.items;
      const oldIdx = items.findIndex((_, i) => `item-${selectedCatIdx}-${i}` === active.id);
      const newIdx = items.findIndex((_, i) => `item-${selectedCatIdx}-${i}` === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const moved = arrayMove(items, oldIdx, newIdx);
      newMenu[selectedCatIdx] = { ...cat, items: moved };
      return newMenu;
    });
  };

  // Form state
  const [itemForm, setItemForm] = useState<MenuItem>({
    name: "",
    nameCn: "",
    nameEn: "",
    price: "",
    img: null,
    visible: true,
  });
  const [catForm, setCatForm] = useState<Omit<MenuCategoryData, "items">>({
    id: "",
    label: "",
    labelCn: "",
    labelEn: "",
    visible: true,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("menu");
      if (data && Array.isArray(data)) {
        setMenuData(data);
      }
    } catch {
      setToast({ message: "Failed to load menu data", type: "error" });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateMenuData = (newData: MenuCategoryData[]) => {
    setMenuData(newData);
  };

  // Item CRUD
  const openAddItem = () => {
    setEditingItemIdx(null);
    setItemForm({ name: "", nameCn: "", nameEn: "", price: "", img: null, visible: true });
    setShowItemDialog(true);
  };

  const openEditItem = (idx: number) => {
    const item = menuData[selectedCatIdx].items[idx];
    setEditingItemIdx(idx);
    // Ensure visible defaults to true for items created before this field existed
    setItemForm({ ...item, visible: item.visible !== false });
    setShowItemDialog(true);
  };

  const saveItem = () => {
    const newData = [...menuData];
    if (editingItemIdx !== null) {
      newData[selectedCatIdx] = {
        ...newData[selectedCatIdx],
        items: newData[selectedCatIdx].items.map((it, i) =>
          i === editingItemIdx ? itemForm : it
        ),
      };
    } else {
      newData[selectedCatIdx] = {
        ...newData[selectedCatIdx],
        items: [...newData[selectedCatIdx].items, itemForm],
      };
    }
    updateMenuData(newData);
    setShowItemDialog(false);
  };

  // Toggle visibility of a menu item without opening the edit dialog.
  // Hidden items stay in the data (so they can be re-shown later) but are
  // filtered out from the public /api/menu response consumed by the homepage.
  const toggleItemVisible = (idx: number) => {
    const newData = [...menuData];
    const items = [...newData[selectedCatIdx].items];
    const item = items[idx];
    if (!item) return;
    items[idx] = { ...item, visible: item.visible === false ? true : false };
    newData[selectedCatIdx] = { ...newData[selectedCatIdx], items };
    updateMenuData(newData);
  };

  const deleteItem = (idx: number) => {
    if (!confirm("Delete this item?")) return;
    const newData = [...menuData];
    newData[selectedCatIdx] = {
      ...newData[selectedCatIdx],
      items: newData[selectedCatIdx].items.filter((_, i) => i !== idx),
    };
    updateMenuData(newData);
  };

  // Category CRUD
  const openAddCat = () => {
    setEditingCatIdx(null);
    setCatForm({ id: "", label: "", labelCn: "", labelEn: "", visible: true });
    setShowCatDialog(true);
  };

  const openEditCat = (idx: number) => {
    const cat = menuData[idx];
    setEditingCatIdx(idx);
    setCatForm({
      id: cat.id,
      label: cat.label,
      labelCn: cat.labelCn,
      labelEn: cat.labelEn,
      visible: cat.visible !== false,
    });
    setShowCatDialog(true);
  };

  const saveCat = () => {
    const newData = [...menuData];
    if (editingCatIdx !== null) {
      newData[editingCatIdx] = {
        ...newData[editingCatIdx],
        ...catForm,
      };
    } else {
      newData.push({ ...catForm, items: [] });
    }
    updateMenuData(newData);
    setShowCatDialog(false);
  };

  // Toggle visibility of a category without opening the edit dialog.
  // Hidden categories (and all their items) are filtered out from the
  // public /api/menu response, so the homepage doesn't show them.
  const toggleCatVisible = (idx: number) => {
    const newData = [...menuData];
    const cat = newData[idx];
    if (!cat) return;
    newData[idx] = { ...cat, visible: cat.visible === false ? true : false };
    updateMenuData(newData);
  };

  const deleteCat = (idx: number) => {
    if (
      !confirm(
        `Delete category "${menuData[idx].label}" and all its items?`
      )
    )
      return;
    const newData = menuData.filter((_, i) => i !== idx);
    updateMenuData(newData);
    if (selectedCatIdx >= newData.length) {
      setSelectedCatIdx(Math.max(0, newData.length - 1));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} />
      </div>
    );
  }

  const currentCat = menuData[selectedCatIdx];
  const totalItems = menuData.reduce((acc, c) => acc + c.items.length, 0);
  const visibleItems = menuData.reduce(
    (acc, c) => acc + c.items.filter((it) => it.visible !== false).length,
    0
  );
  const hiddenItems = totalItems - visibleItems;
  const visibleCats = menuData.filter((c) => c.visible !== false).length;
  const hiddenCats = menuData.length - visibleCats;

  return (
    <div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header with auto-save status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>
            Menu Management
          </h2>
          <p className="text-sm text-gray-500">
            {totalItems} items across {menuData.length} categories
            {(hiddenItems > 0 || hiddenCats > 0) && (
              <span className="text-gray-400">
                {" "}· {visibleCats}/{menuData.length} categories visible
                {hiddenItems > 0 && ` · ${hiddenItems} items hidden`}
              </span>
            )}
          </p>
        </div>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Categories sidebar */}
        <div className="lg:col-span-1">
          <Card className="shadow-md border-0">
            <CardHeader className="pb-3 pt-4 px-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold" style={{ color: BROWN }}>
                  Categories
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={openAddCat}
                  className="h-7 text-xs"
                  style={{ borderColor: GREEN, color: GREEN }}
                >
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-2 pb-3">
              <div className="space-y-1 max-h-[60vh] overflow-y-auto">
                {menuData.map((cat, idx) => {
                  const catVisible = cat.visible !== false;
                  return (
                  <div
                    key={cat.id}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all text-sm ${
                      idx === selectedCatIdx
                        ? "text-white font-semibold shadow-sm"
                        : "hover:bg-gray-100 text-gray-700"
                    }`}
                    style={{
                      ...(idx === selectedCatIdx ? { backgroundColor: GREEN } : {}),
                      opacity: catVisible ? 1 : 0.5,
                    }}
                    onClick={() => setSelectedCatIdx(idx)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ChevronRight
                        className={`w-3 h-3 shrink-0 transition-transform ${
                          idx === selectedCatIdx ? "rotate-90" : ""
                        }`}
                      />
                      <span className="truncate">{cat.label}</span>
                      {!catVisible && (
                        <EyeOff className="w-3 h-3 shrink-0 text-gray-400" />
                      )}
                      <Badge
                        className={`text-[10px] px-1.5 py-0 h-4 ${
                          idx === selectedCatIdx
                            ? "bg-white/20 text-white border-0"
                            : "bg-gray-100 text-gray-500 border-0"
                        }`}
                      >
                        {cat.items.length}
                      </Badge>
                    </div>
                    <div
                      className="flex gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => toggleCatVisible(idx)}
                        className={`p-1 rounded transition-colors ${
                          catVisible
                            ? "hover:bg-green-500/30 text-green-300"
                            : "hover:bg-gray-500/30 text-gray-400"
                        }`}
                        title={catVisible ? "Hide category from website" : "Show category on website"}
                      >
                        {catVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        onClick={() => openEditCat(idx)}
                        className="p-1 hover:bg-white/20 rounded transition-colors"
                        title="Edit category"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => deleteCat(idx)}
                        className="p-1 hover:bg-red-500/30 rounded transition-colors text-red-300"
                        title="Delete category"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Items list */}
        <div className="lg:col-span-3">
          {currentCat ? (
            <Card className="shadow-md border-0">
              <CardHeader className="pb-3 pt-4 px-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle style={{ color: GREEN }}>
                      {currentCat.label}
                    </CardTitle>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {currentCat.labelCn} · {currentCat.labelEn}
                    </p>
                  </div>
                  <Button
                    onClick={openAddItem}
                    className="text-white text-sm h-9 shadow-sm"
                    style={{ backgroundColor: GREEN }}
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add Item
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {/* Table header — columns: Drag(1) Image(1) Name(3) Chinese(2) English(2) Price(2) Actions(1) = 12 */}
                <div className="hidden md:grid md:grid-cols-12 gap-3 px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide border-b">
                  <div className="col-span-1" title="Drag to reorder"></div>
                  <div className="col-span-1">Image</div>
                  <div className="col-span-3">Name</div>
                  <div className="col-span-2">Chinese</div>
                  <div className="col-span-2">English</div>
                  <div className="col-span-2">Price</div>
                  <div className="col-span-1 text-right" title="Toggle visibility, edit, delete">Actions</div>
                </div>

                <div className="space-y-1 max-h-[55vh] overflow-y-auto">
                  {currentCat.items.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <UtensilsCrossed className="w-10 h-10 mx-auto mb-3 opacity-20" />
                      <p className="font-medium">No items in this category</p>
                      <p className="text-xs mt-1">
                        Click &quot;Add Item&quot; to get started
                      </p>
                    </div>
                  ) : (
                    <DndContext sensors={menuSensors} collisionDetection={closestCenter} onDragEnd={handleMenuDragEnd}>
                      <SortableContext items={currentCat.items.map((_, idx) => `item-${selectedCatIdx}-${idx}`)} strategy={verticalListSortingStrategy}>
                        {currentCat.items.map((item, idx) => (
                          <SortableMenuItem key={`item-${selectedCatIdx}-${idx}`} id={`item-${selectedCatIdx}-${idx}`} item={item} idx={idx} imageVersion={imageVersion} onEdit={openEditItem} onDelete={deleteItem} onToggleVisible={toggleItemVisible} />
                        ))}
                      </SortableContext>
                    </DndContext>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-10 text-center text-gray-400 shadow-md border-0">
              <UtensilsCrossed className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p>Select a category to view items</p>
            </Card>
          )}
        </div>
      </div>

      {/* Item Dialog */}
      <Dialog open={showItemDialog} onOpenChange={setShowItemDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle style={{ color: GREEN }}>
              {editingItemIdx !== null ? "Edit Menu Item" : "Add Menu Item"}
            </DialogTitle>
            <DialogDescription>
              {editingItemIdx !== null ? "Update the details of this menu item." : "Fill in the details to create a new menu item."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Name (Indonesian) *</Label>
              <Input
                value={itemForm.name}
                onChange={(e) =>
                  setItemForm({ ...itemForm, name: e.target.value })
                }
                placeholder="e.g. Hakau Kristal"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Name (Chinese) *</Label>
              <Input
                value={itemForm.nameCn}
                onChange={(e) =>
                  setItemForm({ ...itemForm, nameCn: e.target.value })
                }
                placeholder="e.g. 水晶蝦餃"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Name (English) *</Label>
              <Input
                value={itemForm.nameEn}
                onChange={(e) =>
                  setItemForm({ ...itemForm, nameEn: e.target.value })
                }
                placeholder="e.g. Crystal Har Gow"
                className="mt-1"
              />
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price *</Label>
                <Input
                  value={itemForm.price}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, price: e.target.value })
                  }
                  placeholder="e.g. Rp 31.800"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Dish Image</Label>
                {/* Image preview + upload */}
                <div className="mt-1 flex items-start gap-3">
                  {/* Preview thumbnail (with cache-buster for fresh image after upload) */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-200 shrink-0 flex items-center justify-center border border-gray-300">
                    {itemForm.img ? (
                      <img
                        key={`${itemForm.img}-${imageVersion}`}
                        src={`/images/menu/${itemForm.img}.webp?v=${imageVersion}`}
                        alt="Preview"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                          const parent = (e.target as HTMLImageElement).parentElement;
                          if (parent) parent.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-gray-400"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
                        }}
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-gray-400" />
                    )}
                  </div>

                  {/* Upload button + status */}
                  <div className="flex-1">
                    <label className="inline-flex items-center gap-2 px-3 py-2 bg-[#1B5E3B] text-white text-sm font-semibold rounded-lg cursor-pointer hover:bg-[#2D8B5E] transition-colors">
                      <ImageIcon className="w-4 h-4" />
                      {uploading ? "Uploading..." : itemForm.img ? "Change Image" : "Upload Image"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploading(true);
                          try {
                            const formData = new FormData();
                            formData.append("file", file);
                            formData.append("dishName", itemForm.name || "dish");
                            const res = await fetch("/api/sfy-panel/upload", {
                              method: "POST",
                              headers: authHeaders(),
                              body: formData,
                            });
                            const data = await res.json();
                            if (data.success) {
                              setItemForm({ ...itemForm, img: data.imgKey });
                              setImageVersion(Date.now()); // bump cache-buster
                            } else {
                              alert("Upload failed: " + data.error);
                            }
                          } catch (err) {
                            alert("Upload error: " + (err as Error).message);
                          } finally {
                            setUploading(false);
                          }
                        }}
                      />
                    </label>
                    {itemForm.img && (
                      <button
                        type="button"
                        onClick={() => setItemForm({ ...itemForm, img: null })}
                        className="ml-2 text-xs text-red-500 hover:text-red-700 underline"
                      >
                        Remove
                      </button>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {itemForm.img
                        ? `Auto-named: ${itemForm.img}.webp`
                        : "Upload a photo — filename auto-generated. Leave empty for beverages."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <Separator />
            {/* Visibility toggle */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {itemForm.visible !== false ? (
                  <Eye className="w-4 h-4 text-green-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-gray-400" />
                )}
                <Label className="cursor-pointer">Visible on website</Label>
              </div>
              <Switch
                checked={itemForm.visible !== false}
                onCheckedChange={(checked) =>
                  setItemForm({ ...itemForm, visible: checked })
                }
                className="data-[state=checked]:bg-[#1B5E3B]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowItemDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveItem}
              disabled={!itemForm.name || !itemForm.price}
              className="text-white"
              style={{ backgroundColor: GREEN }}
            >
              {editingItemIdx !== null ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category Dialog */}
      <Dialog open={showCatDialog} onOpenChange={setShowCatDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle style={{ color: GREEN }}>
              {editingCatIdx !== null ? "Edit Category" : "Add Category"}
            </DialogTitle>
            <DialogDescription>
              {editingCatIdx !== null ? "Update the details of this menu category." : "Create a new menu category."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Category ID *</Label>
              <Input
                value={catForm.id}
                onChange={(e) =>
                  setCatForm({ ...catForm, id: e.target.value })
                }
                placeholder="e.g. kukus (lowercase, no spaces)"
                className="mt-1"
                disabled={editingCatIdx !== null}
              />
              {editingCatIdx !== null && (
                <p className="text-xs text-gray-400 mt-1">
                  Category ID cannot be changed after creation
                </p>
              )}
            </div>
            <Separator />
            <div>
              <Label>Label (Indonesian) *</Label>
              <Input
                value={catForm.label}
                onChange={(e) =>
                  setCatForm({ ...catForm, label: e.target.value })
                }
                placeholder="e.g. Dim Sum Kukus"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Label (Chinese) *</Label>
              <Input
                value={catForm.labelCn}
                onChange={(e) =>
                  setCatForm({ ...catForm, labelCn: e.target.value })
                }
                placeholder="e.g. 蒸点心"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Label (English) *</Label>
              <Input
                value={catForm.labelEn}
                onChange={(e) =>
                  setCatForm({ ...catForm, labelEn: e.target.value })
                }
                placeholder="e.g. Steamed Dim Sum"
                className="mt-1"
              />
            </div>
            <Separator />
            {/* Visibility toggle */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {catForm.visible !== false ? (
                  <Eye className="w-4 h-4 text-green-600" />
                ) : (
                  <EyeOff className="w-4 h-4 text-gray-400" />
                )}
                <Label className="cursor-pointer">Visible on website</Label>
              </div>
              <Switch
                checked={catForm.visible !== false}
                onCheckedChange={(checked) =>
                  setCatForm({ ...catForm, visible: checked })
                }
                className="data-[state=checked]:bg-[#1B5E3B]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCatDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={saveCat}
              disabled={!catForm.id || !catForm.label}
              className="text-white"
              style={{ backgroundColor: GREEN }}
            >
              {editingCatIdx !== null ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─── Branches Management ───────────────────────────── */

function BranchManager() {
  const [branches, setBranches] = useState<BranchData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Auto-save: watches branches and PUTs to server after a short debounce.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave(
    branches,
    (data) => apiSaveData("branches", data),
    {
      enabled: !loading,
      delay: 1500,
      onSuccess: () => setToast({ message: "Branches auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );
  const [showDialog, setShowDialog] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [form, setForm] = useState<BranchData>({
    name: "",
    nameCn: "",
    address: "",
    phone: "",
    waLink: "",
    mapsLink: "",
    mapEmbed: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("branches");
      if (data && Array.isArray(data)) {
        setBranches(data);
      }
    } catch {
      setToast({ message: "Failed to load branches", type: "error" });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdd = () => {
    setEditingIdx(null);
    setForm({
      name: "",
      nameCn: "",
      address: "",
      phone: "",
      waLink: "",
      mapsLink: "",
      mapEmbed: "",
    });
    setShowDialog(true);
  };

  const openEdit = (idx: number) => {
    setEditingIdx(idx);
    setForm({ ...branches[idx] });
    setShowDialog(true);
  };

  const saveBranch = () => {
    const newBranches = [...branches];
    if (editingIdx !== null) {
      newBranches[editingIdx] = form;
    } else {
      newBranches.push(form);
    }
    setBranches(newBranches);
    setShowDialog(false);
  };

  const deleteBranch = (idx: number) => {
    if (!confirm(`Delete "${branches[idx].name}"?`)) return;
    setBranches(branches.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} />
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>
            Branches Management
          </h2>
          <p className="text-sm text-gray-500">
            {branches.length} branch(es)
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <SaveStatus
            saving={saving}
            hasChanges={hasChanges}
            lastSavedAt={lastSavedAt}
            error={error}
          />
          <Button
            onClick={openAdd}
            className="text-white shadow-sm"
            style={{ backgroundColor: GREEN }}
          >
            <Plus className="w-4 h-4 mr-2" /> Add Branch
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {branches.map((branch, idx) => (
          <Card key={idx} className="shadow-md border-0 overflow-hidden">
            <div
              className="h-1"
              style={{ backgroundColor: GOLD }}
            />
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4" style={{ color: RED }} />
                    <h3
                      className="font-bold text-lg"
                      style={{ color: GREEN }}
                    >
                      {branch.name}
                    </h3>
                    <Badge
                      className="border-0 text-white"
                      style={{ backgroundColor: GOLD }}
                    >
                      {branch.nameCn}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-1 ml-6">
                    {branch.address}
                  </p>
                  <p className="text-sm text-gray-500 ml-6">
                    {branch.phone}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(idx)}
                    className="shadow-sm"
                  >
                    <Pencil className="w-4 h-4 mr-1" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 shadow-sm"
                    onClick={() => deleteBranch(idx)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {branches.length === 0 && (
          <Card className="p-10 text-center text-gray-400 shadow-md border-0">
            <MapPin className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="font-medium">No branches yet</p>
            <p className="text-xs mt-1">Click &quot;Add Branch&quot; to add one</p>
          </Card>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
          {/* Header */}
          <DialogHeader className="px-4 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-gray-100 flex-shrink-0">
            <DialogTitle className="flex items-center gap-2 text-xl" style={{ color: GREEN }}>
              <MapPin className="w-5 h-5" style={{ color: GREEN }} />
              {editingIdx !== null ? "Edit Branch" : "Add Branch"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              {editingIdx !== null
                ? "Update branch details"
                : "Add a new branch location"}
            </DialogDescription>
          </DialogHeader>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
            {/* Section 1: Branch Information */}
            <section className="bg-gray-50/60 rounded-lg p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-4 h-4" style={{ color: GOLD }} />
                <h3
                  className="text-sm font-bold uppercase tracking-wide"
                  style={{ color: BROWN }}
                >
                  Branch Information
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>
                    Branch Name <span style={{ color: RED }}>*</span>
                  </Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Penuin Branch"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label>
                    Chinese Name{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Input
                    value={form.nameCn}
                    onChange={(e) => setForm({ ...form, nameCn: e.target.value })}
                    placeholder="e.g. 本尼分店"
                    className="mt-1.5"
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Contact */}
            <section className="bg-gray-50/60 rounded-lg p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-4">
                <Phone className="w-4 h-4" style={{ color: GREEN }} />
                <h3
                  className="text-sm font-bold uppercase tracking-wide"
                  style={{ color: BROWN }}
                >
                  Contact
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>
                    Phone{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="e.g. 0811 7707 703"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5" style={{ color: "#25D366" }} />
                    WhatsApp Link{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Input
                    value={form.waLink}
                    onChange={(e) => setForm({ ...form, waLink: e.target.value })}
                    placeholder="https://wa.me/628117707703"
                    className="mt-1.5"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Format: https://wa.me/6281XXXXXXXX
                  </p>
                </div>
              </div>
            </section>

            {/* Section 3: Location & Maps */}
            <section className="bg-gray-50/60 rounded-lg p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-4">
                <ExternalLink className="w-4 h-4" style={{ color: RED }} />
                <h3
                  className="text-sm font-bold uppercase tracking-wide"
                  style={{ color: BROWN }}
                >
                  Location &amp; Maps
                </h3>
              </div>
              <div className="space-y-4">
                <div>
                  <Label>
                    Address <span style={{ color: RED }}>*</span>
                  </Label>
                  <Textarea
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Full street address of the branch"
                    className="mt-1.5"
                    rows={2}
                  />
                </div>
                <div>
                  <Label>
                    Google Maps Link{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Input
                    value={form.mapsLink}
                    onChange={(e) => setForm({ ...form, mapsLink: e.target.value })}
                    placeholder="https://maps.google.com/?q=..."
                    className="mt-1.5"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Direct link to open in Google Maps app
                  </p>
                </div>
                <div>
                  <Label>
                    Google Maps Embed URL{" "}
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </Label>
                  <Textarea
                    value={form.mapEmbed}
                    onChange={(e) => setForm({ ...form, mapEmbed: e.target.value })}
                    placeholder="https://www.google.com/maps/embed?pb=..."
                    className="mt-1.5"
                    rows={2}
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Embed URL from Google Maps → Share → Embed a map → Copy the src
                    URL. Used for the iframe preview on the website.
                  </p>
                  {form.mapEmbed && (
                    <div className="mt-2 rounded-md overflow-hidden border border-gray-200 bg-white">
                      <iframe
                        src={form.mapEmbed}
                        className="w-full"
                        style={{ height: 200, border: 0 }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title="Map Embed Preview"
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Sticky footer */}
          <div className="px-4 sm:px-6 py-4 border-t border-gray-100 bg-white flex flex-col sm:flex-row sm:items-center gap-3 flex-shrink-0">
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <span style={{ color: RED }}>*</span> Required fields
            </p>
            <div className="flex gap-2 justify-end sm:ml-auto">
              <Button
                variant="outline"
                onClick={() => setShowDialog(false)}
                className="gap-1.5 text-gray-600 border-gray-300 hover:bg-gray-50 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
                Cancel
              </Button>
              <Button
                onClick={saveBranch}
                disabled={!form.name || !form.address}
                className="gap-1.5 disabled:opacity-100 hover:brightness-90 transition-all duration-150"
                style={{
                  backgroundColor:
                    !form.name || !form.address ? "#d1d5db" : GREEN,
                  color: !form.name || !form.address ? "#6b7280" : "#ffffff",
                }}
              >
                <Check className="w-4 h-4" />
                {editingIdx !== null ? "Update Branch" : "Add Branch"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─── Settings Management ───────────────────────────── */

function SettingsManager() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Auto-save: watches settings and PUTs to server after a short debounce.
  // Only enabled once settings has been loaded from the server.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<SiteSettings | null>(
    settings,
    (data) => apiSaveData("settings", data),
    {
      enabled: !loading && settings !== null,
      delay: 1500,
      onSuccess: () => setToast({ message: "Settings auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("settings");
      if (data) {
        setSettings(data as SiteSettings);
      }
    } catch {
      setToast({ message: "Failed to load settings", type: "error" });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateSetting = useCallback((path: string, value: unknown) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const newSettings = { ...prev };
      const keys = path.split(".");
      let obj: Record<string, unknown> = newSettings as unknown as Record<
        string,
        unknown
      >;
      for (let i = 0; i < keys.length - 1; i++) {
        obj[keys[i]] = { ...(obj[keys[i]] as Record<string, unknown>) };
        obj = obj[keys[i]] as Record<string, unknown>;
      }
      obj[keys[keys.length - 1]] = value;
      return newSettings;
    });
  }, []);

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} />
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <h2 className="text-xl font-bold" style={{ color: GREEN }}>
          Settings
        </h2>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      <div className="space-y-6">
        {/* Operating Hours */}
        <Card className="shadow-md border-0 overflow-hidden">
          <div className="h-1" style={{ backgroundColor: GOLD }} />
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle
              className="flex items-center gap-2 text-base"
              style={{ color: GREEN }}
            >
              <Clock className="w-4 h-4" style={{ color: GOLD }} /> Operating
              Hours
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div>
                <Label>Open Time</Label>
                <Input
                  value={settings.operatingHours.open}
                  onChange={(e) =>
                    updateSetting("operatingHours.open", e.target.value)
                  }
                  placeholder="07:00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Close Time</Label>
                <Input
                  value={settings.operatingHours.close}
                  onChange={(e) =>
                    updateSetting("operatingHours.close", e.target.value)
                  }
                  placeholder="22:00"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Last Order</Label>
                <Input
                  value={settings.operatingHours.lastOrder}
                  onChange={(e) =>
                    updateSetting("operatingHours.lastOrder", e.target.value)
                  }
                  placeholder="21:30"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Timezone</Label>
                <Input
                  value={settings.operatingHours.timezone}
                  onChange={(e) =>
                    updateSetting("operatingHours.timezone", e.target.value)
                  }
                  placeholder="WIB"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Days</Label>
                <Input
                  value={settings.operatingHours.days}
                  onChange={(e) =>
                    updateSetting("operatingHours.days", e.target.value)
                  }
                  placeholder="Every Day"
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Social Links */}
        <Card className="shadow-md border-0 overflow-hidden">
          <div className="h-1" style={{ backgroundColor: GOLD }} />
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle
              className="flex items-center gap-2 text-base"
              style={{ color: GREEN }}
            >
              <Share2 className="w-4 h-4" style={{ color: GOLD }} /> Social
              Links
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Instagram URL</Label>
                <Input
                  value={settings.socialLinks.instagram}
                  onChange={(e) =>
                    updateSetting("socialLinks.instagram", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Instagram Handle</Label>
                <Input
                  value={settings.socialLinks.instagramHandle}
                  onChange={(e) =>
                    updateSetting(
                      "socialLinks.instagramHandle",
                      e.target.value
                    )
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Facebook URL</Label>
                <Input
                  value={settings.socialLinks.facebook}
                  onChange={(e) =>
                    updateSetting("socialLinks.facebook", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Facebook Name</Label>
                <Input
                  value={settings.socialLinks.facebookName}
                  onChange={(e) =>
                    updateSetting("socialLinks.facebookName", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>WhatsApp URL</Label>
                <Input
                  value={settings.socialLinks.whatsapp}
                  onChange={(e) =>
                    updateSetting("socialLinks.whatsapp", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Display Phone Number</Label>
                <Input
                  value={settings.socialLinks.whatsappDisplay}
                  onChange={(e) =>
                    updateSetting(
                      "socialLinks.whatsappDisplay",
                      e.target.value
                    )
                  }
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hero Section */}
        <Card className="shadow-md border-0 overflow-hidden">
          <div className="h-1" style={{ backgroundColor: GOLD }} />
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle
              className="flex items-center gap-2 text-base"
              style={{ color: GREEN }}
            >
              <Star className="w-4 h-4" style={{ color: GOLD }} /> Hero Section
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>heroLine1A</Label>
                <Input
                  value={settings.heroSection.heroLine1A}
                  onChange={(e) =>
                    updateSetting("heroSection.heroLine1A", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>heroNonHalal</Label>
                <Input
                  value={settings.heroSection.heroNonHalal}
                  onChange={(e) =>
                    updateSetting("heroSection.heroNonHalal", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>heroLine2A</Label>
                <Input
                  value={settings.heroSection.heroLine2A}
                  onChange={(e) =>
                    updateSetting("heroSection.heroLine2A", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>heroBatam</Label>
                <Input
                  value={settings.heroSection.heroBatam}
                  onChange={(e) =>
                    updateSetting("heroSection.heroBatam", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Info */}
        <Card className="shadow-md border-0 overflow-hidden">
          <div className="h-1" style={{ backgroundColor: GOLD }} />
          <CardHeader className="pb-3 pt-5 px-5">
            <CardTitle
              className="flex items-center gap-2 text-base"
              style={{ color: GREEN }}
            >
              <Phone className="w-4 h-4" style={{ color: GOLD }} /> Contact
              Info
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Location</Label>
                <Input
                  value={settings.contactInfo.location}
                  onChange={(e) =>
                    updateSetting("contactInfo.location", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Type</Label>
                <Input
                  value={settings.contactInfo.type}
                  onChange={(e) =>
                    updateSetting("contactInfo.type", e.target.value)
                  }
                  className="mt-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Website Photos Section ── */}
        <Card className="shadow-md border-0 mt-6">
          <CardHeader className="bg-gray-50/80 rounded-t-lg">
            <CardTitle className="flex items-center gap-2 text-base" style={{ color: BROWN }}>
              <ImageIcon className="w-4 h-4" style={{ color: GREEN }} />
              Website Photos
            </CardTitle>
            <p className="text-xs text-gray-500 mt-1">
              Upload foto untuk About section. Foto akan otomatis menggantikan yang lama. Untuk promo dan gallery, gunakan tab terpisah.
            </p>
          </CardHeader>
          <CardContent className="p-4 space-y-6">

            {/* About Section Photo (used on homepage About section) */}
            <div>
              <h4 className="text-sm font-bold mb-3" style={{ color: GREEN }}>About Section Photo</h4>
              <div className="grid grid-cols-1 gap-3">
                <PhotoUploader
                  label="About Photo"
                  currentSrc="/images/about_photo.webp"
                  targetPath="/images/about_photo.webp"
                  size="medium"
                  onUploaded={() => { /* photo uploaded directly to server */ }}
                />
              </div>
            </div>

          </CardContent>
        </Card>

      </div>
    </div>
  );
}

/* ─── Photo Uploader Component (for Settings) ─── */
function PhotoUploader({ label, currentSrc, targetPath, onUploaded, size = "large" }: {
  label: string;
  currentSrc: string;
  targetPath: string;
  onUploaded: () => void;
  /**
   * Thumbnail size preset.
   * - "large" (default): full-width square (used for hero/large feature photos)
   * - "medium": 12rem x 9rem landscape (used for About section)
   * - "small": 8rem x 8rem square (used for compact grids)
   */
  size?: "large" | "medium" | "small";
}) {
  const [uploading, setUploading] = useState(false);
  const [version, setVersion] = useState(0);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("targetPath", targetPath);
      const res = await fetch("/api/sfy-panel/upload", {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setVersion(Date.now());
        onUploaded();
      } else {
        alert("Upload failed: " + data.error);
      }
    } catch (err) {
      alert("Upload error: " + (err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  // Size presets for the thumbnail box.
  const sizeClasses = {
    large: "w-full aspect-square",
    medium: "w-48 h-36", // 192px × 144px landscape
    small: "w-24 h-24", // 96px × 96px square
  }[size];

  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className={`mt-1 relative ${sizeClasses} rounded-lg overflow-hidden bg-gray-200 border border-gray-300 group shrink-0`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`${currentSrc}-${version}`}
          src={`${currentSrc}?v=${version}`}
          alt={label}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
        {/* Upload overlay on hover */}
        <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
          <div className="text-white text-xs font-semibold flex flex-col items-center gap-1">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <ImageIcon className="w-5 h-5" />
                <span>Change</span>
              </>
            )}
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
            }}
          />
        </label>
      </div>
    </div>
  );
}

/* ─── Translations Management ───────────────────────── */

/**
 * Auto-growing textarea.
 * - Grows to fit content (no inner scroll for short/medium text)
 * - Still user-resizable via the resize-y handle (max-height enforced via CSS)
 * - Min 2 rows, max ~16 rows visible before scroll kicks in
 * - Pass `label` to render a colored label above the textarea (card mode).
 *   Omit `label` for table-cell mode (just the textarea, no wrapper).
 */
function AutoGrowTextarea({
  value,
  onChange,
  placeholder,
  rows = 2,
  label,
  labelColor,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  label?: string;
  labelColor?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Re-measure on every value change (and on mount).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reset to auto first so scrollHeight measures content height correctly.
    el.style.height = "auto";
    // Use scrollHeight + small buffer to avoid clipping descenders.
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);

  const textareaEl = (
    <Textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="text-sm mt-0.5 resize-y min-h-[44px] leading-relaxed w-full"
      style={{
        maxHeight: "24rem", // ~16 rows cap before internal scroll
        overflowY: "auto",
      }}
    />
  );

  if (!label) {
    // Table-cell mode: just the textarea, no wrapper div / label.
    return textareaEl;
  }

  // Card mode: label + textarea wrapped in a div.
  return (
    <div>
      <Label className={`text-[10px] font-bold uppercase tracking-wide ${labelColor || ""}`}>
        {label}
      </Label>
      {textareaEl}
    </div>
  );
}

function TranslationsManager() {
  const [translations, setTranslations] = useState<TranslationsData>({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSection, setSelectedSection] = useState<string>("all");

  // Auto-save: watches translations and PUTs to server after a short debounce.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<TranslationsData>(
    translations,
    (data) => apiSaveData("translations", data),
    {
      enabled: !loading && Object.keys(translations).length > 0,
      delay: 1500,
      onSuccess: () => setToast({ message: "Translations auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("translations");
      if (data && typeof data === "object") {
        setTranslations(data as TranslationsData);
      }
    } catch {
      setToast({ message: "Failed to load translations", type: "error" });
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateTranslation = (
    key: string,
    lang: "en" | "cn" | "id",
    value: string
  ) => {
    setTranslations((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [lang]: value,
      },
    }));
  };

  // Group translations by section
  const sections = useMemo(() => {
    const groups: Record<string, string[]> = {};
    const keyPrefixes: Record<string, string> = {
      hero: "Hero",
      nav: "Navigation",
      about: "About",
      value: "Our Value",
      signature: "Signature",
      menu: "Menu",
      cat: "Categories",
      promo: "Promo",
      branches: "Branches",
      branch: "Branches",
      gallery: "Gallery",
      communal: "Communal",
      contact: "Contact",
      operating: "Operating Hours",
      everyday: "Operating Hours",
      open: "Operating Hours",
      close: "Operating Hours",
      footer: "Footer",
    };

    Object.keys(translations).forEach((key) => {
      const prefix = key
        .replace(/([A-Z])/g, "_$1")
        .split("_")[0]
        .toLowerCase();
      const section = keyPrefixes[prefix] || "Other";
      if (!groups[section]) groups[section] = [];
      groups[section].push(key);
    });

    return groups;
  }, [translations]);

  // Filter translations
  const filteredKeys = useMemo(() => {
    let keys: string[] = [];

    if (selectedSection === "all") {
      keys = Object.keys(translations);
    } else {
      keys = sections[selectedSection] || [];
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      keys = keys.filter(
        (k) =>
          k.toLowerCase().includes(q) ||
          translations[k]?.en?.toLowerCase().includes(q) ||
          translations[k]?.cn?.includes(q) ||
          translations[k]?.id?.toLowerCase().includes(q)
      );
    }

    return keys;
  }, [translations, selectedSection, sections, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} />
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>
            Website Content
          </h2>
          <p className="text-sm text-gray-500">
            Edit semua text website (Hero, About, Value, Promo, dll) dalam 3 bahasa
          </p>
        </div>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      {/* Search and filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search translations..."
            className="pl-10"
          />
        </div>
        <Select value={selectedSection} onValueChange={setSelectedSection}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Filter by section" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sections</SelectItem>
            {Object.keys(sections)
              .sort()
              .map((section) => (
                <SelectItem key={section} value={section}>
                  {section} ({sections[section].length})
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {/* Translations table — one row per key, columns: Key | EN | CN | ID, each cell auto-grows */}
      <Card className="shadow-md border-0 overflow-hidden">
        <div className="h-1" style={{ backgroundColor: GOLD }} />
        <div className="max-h-[70vh] overflow-auto">
          <Table className="text-sm">
            <TableHeader>
              <TableRow className="bg-gray-50/80 hover:bg-gray-50/80 sticky top-0 z-10">
                <TableHead className="bg-gray-50/80 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-gray-600" style={{ minWidth: 160, width: 180 }}>
                  Key
                </TableHead>
                <TableHead className="bg-gray-50/80 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-blue-600" style={{ minWidth: 280 }}>
                  English
                </TableHead>
                <TableHead className="bg-gray-50/80 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-red-600" style={{ minWidth: 240 }}>
                  Chinese
                </TableHead>
                <TableHead className="bg-gray-50/80 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-green-600" style={{ minWidth: 280 }}>
                  Indonesian
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredKeys.map((key) => {
                const enVal = translations[key]?.en || "";
                const cnVal = translations[key]?.cn || "";
                const idVal = translations[key]?.id || "";
                const longest = Math.max(enVal.length, cnVal.length, idVal.length);
                const rows = longest > 200 ? 6 : longest > 100 ? 4 : longest > 40 ? 3 : 2;
                return (
                  <TableRow key={key} className="align-top hover:bg-amber-50/30">
                    <TableCell className="align-top py-3 pr-3 whitespace-normal" style={{ width: 180 }}>
                      <div className="flex flex-col gap-1">
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] px-1.5 break-all leading-tight whitespace-normal"
                          style={{ borderColor: GOLD, color: BROWN }}
                        >
                          {key}
                        </Badge>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap">{longest} chars</span>
                      </div>
                    </TableCell>
                    <TableCell className="align-top py-2 pr-2 whitespace-normal">
                      <AutoGrowTextarea
                        value={enVal}
                        onChange={(v) => updateTranslation(key, "en", v)}
                        rows={rows}
                        placeholder="English text..."
                      />
                    </TableCell>
                    <TableCell className="align-top py-2 pr-2 whitespace-normal">
                      <AutoGrowTextarea
                        value={cnVal}
                        onChange={(v) => updateTranslation(key, "cn", v)}
                        rows={rows}
                        placeholder="中文文本..."
                      />
                    </TableCell>
                    <TableCell className="align-top py-2 pr-2 whitespace-normal">
                      <AutoGrowTextarea
                        value={idVal}
                        onChange={(v) => updateTranslation(key, "id", v)}
                        rows={rows}
                        placeholder="Teks Indonesia..."
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredKeys.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-gray-400 py-12">
                    No translations found. Try a different search or section filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}

/* ─── Main Admin Dashboard ──────────────────────────── */

export function AdminPanel({ onClose }: { onClose?: () => void }) {
  const [isAuth, setIsAuth] = useState(false);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("menu");

  const checkAuth = async () => {
    try {
      const authenticated = await apiCheckAuth();
      setIsAuth(authenticated);
    } catch {
      setIsAuth(false);
    }
    setChecking(false);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const handleLogin = () => {
    setIsAuth(true);
  };

  const handleLogout = async () => {
    await apiLogout();
    setIsAuth(false);
  };

  if (checking) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: GREEN_DARK }}
      >
        <div className="text-center">
          <div className="relative w-28 h-20 mx-auto mb-4">
            <Image
              src="/images/logo_new.webp"
              alt="Si Fang Yuan"
              fill
              className="object-contain"
            />
          </div>
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-white" />
        </div>
      </div>
    );
  }

  if (!isAuth) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: CREAM }}>
      {/* Top bar */}
      <header
        className="sticky top-0 z-50 shadow-lg"
        style={{ backgroundColor: GREEN_DARK }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-10">
                <Image
                  src="/images/logo_new.webp"
                  alt="Logo"
                  fill
                  className="object-contain"
                />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-white font-bold text-sm">
                  Si Fang Yuan 四方缘
                </h1>
                <p className="text-xs" style={{ color: GOLD }}>
                  Admin Dashboard
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <LogOut className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
            {onClose && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-white/70 hover:text-white hover:bg-white/10"
              >
                <ChevronRight className="w-4 h-4 mr-1 rotate-180" />
                <span className="hidden sm:inline">Back to Site</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 w-full sm:w-auto grid grid-cols-7 sm:inline-flex h-auto gap-1 bg-white p-1 rounded-lg shadow-sm border">
            <TabsTrigger
              value="menu"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={
                activeTab === "menu"
                  ? { backgroundColor: GREEN }
                  : undefined
              }
            >
              <UtensilsCrossed className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Menu</span>
            </TabsTrigger>
            <TabsTrigger
              value="branches"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={
                activeTab === "branches"
                  ? { backgroundColor: GREEN }
                  : undefined
              }
            >
              <MapPin className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Branches</span>
            </TabsTrigger>
            <TabsTrigger
              value="settings"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={
                activeTab === "settings"
                  ? { backgroundColor: GREEN }
                  : undefined
              }
            >
              <Settings className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
            <TabsTrigger
              value="translations"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={
                activeTab === "translations"
                  ? { backgroundColor: GREEN }
                  : undefined
              }
            >
              <Languages className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Content</span>
            </TabsTrigger>
            <TabsTrigger
              value="promo"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={activeTab === "promo" ? { backgroundColor: GREEN } : undefined}
            >
              <Megaphone className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Promo</span>
            </TabsTrigger>
            <TabsTrigger
              value="gallery"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={activeTab === "gallery" ? { backgroundColor: GREEN } : undefined}
            >
              <Images className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Gallery</span>
            </TabsTrigger>
            <TabsTrigger
              value="reviews"
              className="data-[state=active]:text-white data-[state=active]:shadow-sm text-xs sm:text-sm px-3 py-2.5"
              style={activeTab === "reviews" ? { backgroundColor: GREEN } : undefined}
            >
              <Star className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Reviews</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="menu">
            <MenuManager />
          </TabsContent>
          <TabsContent value="branches">
            <BranchManager />
          </TabsContent>
          <TabsContent value="settings">
            <SettingsManager />
          </TabsContent>
          <TabsContent value="translations">
            <TranslationsManager />
          </TabsContent>
          <TabsContent value="promo">
            <PromoManager />
          </TabsContent>
          <TabsContent value="gallery">
            <GalleryManager />
          </TabsContent>
          <TabsContent value="reviews">
            <ReviewManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/* ─── Gallery Manager ─── */
/* ─── Sortable Menu Item (DnD) ─── */
function SortableMenuItem({ id, item, idx, imageVersion, onEdit, onDelete, onToggleVisible }: {
  id: string;
  item: MenuItem;
  idx: number;
  imageVersion: number;
  onEdit: (idx: number) => void;
  onDelete: (idx: number) => void;
  onToggleVisible: (idx: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  // Items are visible by default (visible !== false). Backward-compatible with
  // items in menu.json that don't yet have the `visible` field.
  const isVisible = item.visible !== false;
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isVisible ? 1 : 0.45,
    zIndex: isDragging ? 50 : "auto",
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.15)" : "none",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center p-3 bg-gray-50/80 rounded-lg hover:bg-gray-100/80 transition-colors group">
      {/* Drag handle icon — ONLY this is draggable (click + drag here to reorder) */}
      <div {...listeners} className="hidden md:flex md:col-span-1 text-gray-400 hover:text-gray-700 items-center justify-center cursor-grab active:cursor-grabbing touch-none">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
      </div>
      {/* Image */}
      <div className="md:col-span-1 hidden md:flex">
        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-200 shrink-0 flex items-center justify-center relative">
          {item.img ? (
            <img key={`${item.img}-${imageVersion}`} src={`/images/menu/${item.img}.webp?v=${imageVersion}`} alt={item.name} className="object-cover w-full h-full" onError={e => { (e.target as HTMLImageElement).style.opacity = "0.2"; }} />
          ) : (
            <ImageIcon className="w-4 h-4 text-gray-400" />
          )}
          {!isVisible && (
            <div className="absolute inset-0 bg-gray-500/30 flex items-center justify-center">
              <EyeOff className="w-3.5 h-3.5 text-white" />
            </div>
          )}
        </div>
      </div>
      {/* Name */}
      <div className="md:col-span-3">
        <p className="font-semibold text-sm truncate" style={{ color: BROWN }}>{item.name}</p>
        <p className="text-xs text-gray-400 md:hidden">{item.nameCn} · {item.nameEn}</p>
      </div>
      {/* Chinese */}
      <div className="md:col-span-2 hidden md:block"><p className="text-sm text-gray-600 truncate">{item.nameCn}</p></div>
      {/* English */}
      <div className="md:col-span-2 hidden md:block"><p className="text-sm text-gray-600 truncate">{item.nameEn}</p></div>
      {/* Price */}
      <div className="md:col-span-2"><p className="font-bold text-sm" style={{ color: RED }}>{item.price}</p></div>
      {/* Actions: visibility toggle + edit + delete */}
      <div className="md:col-span-1 flex justify-end items-center gap-1">
        <button
          onClick={() => onToggleVisible(idx)}
          className={`p-1.5 rounded transition-colors ${isVisible ? "hover:bg-green-100 text-green-600" : "hover:bg-gray-200 text-gray-400"}`}
          title={isVisible ? "Hide from website" : "Show on website"}
        >
          {isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
        <button onClick={() => onEdit(idx)} className="p-1.5 hover:bg-blue-100 rounded transition-colors text-blue-600" title="Edit"><Pencil className="w-4 h-4" /></button>
        <button onClick={() => onDelete(idx)} className="p-1.5 hover:bg-red-100 rounded transition-colors text-red-600" title="Delete"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

interface GalleryItemData { id: string; src: string; alt: string; span: boolean; visible: boolean; order: number; }

function GalleryManager() {
  const [items, setItems] = useState<GalleryItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [newAlt, setNewAlt] = useState("");
  const [newSpan, setNewSpan] = useState(false);

  // Auto-save: watches items and PUTs to server after a short debounce.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<GalleryItemData[]>(
    items,
    (data) => apiSaveData("gallery", data),
    {
      enabled: !loading,
      delay: 1500,
      onSuccess: () => setToast({ message: "Gallery auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try { const data = await apiGetData("gallery"); if (Array.isArray(data)) setItems(data as GalleryItemData[]); }
    catch { setToast({ message: "Failed to load gallery", type: "error" }); }
    setLoading(false);
  };

  const toggleVisible = (id: string) => { setItems(p => p.map(i => i.id === id ? { ...i, visible: !i.visible } : i)); };
  const toggleSpan = (id: string) => { setItems(p => p.map(i => i.id === id ? { ...i, span: !i.span } : i)); };
  const deleteItem = (id: string) => { if (!confirm("Remove from gallery? (file stays)")) return; setItems(p => p.filter(i => i.id !== id)); };
  const updateAlt = (id: string, alt: string) => { setItems(p => p.map(i => i.id === id ? { ...i, alt } : i)); };

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems(prev => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const oldIdx = sorted.findIndex(i => i.id === active.id);
      const newIdx = sorted.findIndex(i => i.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const moved = arrayMove(sorted, oldIdx, newIdx);
      return moved.map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  const handleAddNew = async (file: File) => {
    setUploadingNew(true);
    try {
      const fd = new FormData(); fd.append("file", file); fd.append("dishName", newAlt || "gallery");
      const res = await fetch("/api/sfy-panel/upload", { method: "POST", headers: authHeaders(), body: fd });
      const data = await res.json();
      if (data.success) {
        setItems(p => [...p, { id: `gallery_${Date.now()}`, src: `/images/menu/${data.imgKey}`, alt: newAlt || "Gallery Image", span: newSpan, visible: true, order: p.length + 1 }]);
        setNewAlt(""); setNewSpan(false);
        setToast({ message: "Uploaded! Auto-saving...", type: "success" });
      } else { alert("Upload failed: " + data.error); }
    } catch (e) { alert("Upload error: " + (e as Error).message); }
    setUploadingNew(false);
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} /></div>;

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>Gallery Management</h2>
          <p className="text-sm text-gray-500">{items.length} images · {items.filter(i => i.visible).length} visible · {items.filter(i => !i.visible).length} hidden</p>
        </div>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      <Card className="shadow-md border-0 mb-6">
        <CardHeader className="bg-gray-50/80 rounded-t-lg"><CardTitle className="text-base" style={{ color: BROWN }}>Add New Image</CardTitle></CardHeader>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
            <div className="flex-1 w-full"><Label>Alt Text</Label><Input value={newAlt} onChange={e => setNewAlt(e.target.value)} placeholder="e.g. Fresh Hakau" className="mt-1" /></div>
            <div className="flex items-center gap-2"><Label className="text-xs whitespace-nowrap">Large (span)</Label><Switch checked={newSpan} onCheckedChange={setNewSpan} /></div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer text-white text-sm font-semibold shrink-0" style={{ backgroundColor: GREEN }}>
              {uploadingNew ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}{uploadingNew ? "Uploading..." : "Upload & Add"}
              <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleAddNew(f); }} />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-md border-0">
        <CardHeader className="bg-gray-50/80 rounded-t-lg"><CardTitle className="text-base" style={{ color: BROWN }}>Gallery Images ({items.length}) — Drag to Reorder</CardTitle></CardHeader>
        <CardContent className="p-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={[...items].sort((a, b) => a.order - b.order).map(i => i.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {[...items].sort((a, b) => a.order - b.order).map((item) => (
                  <SortableGalleryItem key={item.id} item={item} onToggleVisible={toggleVisible} onToggleSpan={toggleSpan} onDelete={deleteItem} onUpdateAlt={updateAlt} />
                ))}
                {items.length === 0 && <div className="text-center py-8 text-gray-400">No gallery images. Upload one above.</div>}
              </div>
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─── Promo Manager (Carousel + Popups) ─── */

function PromoManager() {
  return (
    <div className="space-y-8">
      <PromoPopupManager />
      <div className="h-px bg-gray-200" />
      <PromoCarouselManager />
    </div>
  );
}

/* ─── Promo Popup Manager (radio-style visibility: only 1 active) ─── */

function PromoPopupManager() {
  const [items, setItems] = useState<PromoPopupItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newMakeActive, setNewMakeActive] = useState(false);

  // Auto-save
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<PromoPopupItemData[]>(
    items,
    (data) => apiSaveData("promoPopups", data),
    {
      enabled: !loading,
      delay: 1500,
      onSuccess: () => setToast({ message: "Promo popup auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("promoPopups");
      if (Array.isArray(data)) setItems(data as PromoPopupItemData[]);
    } catch {
      setToast({ message: "Failed to load promo popups", type: "error" });
    }
    setLoading(false);
  };

  // Set one popup as the active one; all others become hidden.
  const setActive = (id: string) => {
    setItems(prev => prev.map(p => ({ ...p, visible: p.id === id })));
  };
  // Toggle off (if currently active, becomes inactive).
  const toggleVisible = (id: string) => {
    setItems(prev => prev.map(p => p.id === id ? { ...p, visible: !p.visible } : { ...p, visible: false }));
  };
  const updateField = (id: string, field: "title" | "description" | "image", value: string) => {
    setItems(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };
  const deleteItem = (id: string) => {
    if (!confirm("Delete this promo popup?")) return;
    setItems(prev => prev.filter(p => p.id !== id));
  };

  const handleAddNew = async (file: File) => {
    setUploadingNew(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dishName", newTitle || "promo-popup");
      const res = await fetch("/api/sfy-panel/upload", { method: "POST", headers: authHeaders(), body: fd });
      const data = await res.json();
      if (data.success) {
        // Title and description are optional — admin can leave them blank
        // and the homepage will just show the popup image + CTA buttons.
        const newItem: PromoPopupItemData = {
          id: `popup_${Date.now()}`,
          image: `/images/menu/${data.imgKey}`,
          title: newTitle.trim(),
          description: newDesc.trim(),
          visible: newMakeActive,
        };
        setItems(prev => {
          if (newMakeActive) {
            // Demote all others so only the new one is active.
            return [...prev.map(p => ({ ...p, visible: false })), newItem];
          }
          return [...prev, newItem];
        });
        setNewTitle("");
        setNewDesc("");
        setNewMakeActive(false);
        setToast({ message: "Popup created! Auto-saving...", type: "success" });
      } else {
        alert("Upload failed: " + data.error);
      }
    } catch (e) {
      alert("Upload error: " + (e as Error).message);
    }
    setUploadingNew(false);
  };

  const handleReplaceImage = async (id: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("dishName", `popup-${id}`);
    try {
      const res = await fetch("/api/sfy-panel/upload", { method: "POST", headers: authHeaders(), body: fd });
      const data = await res.json();
      if (data.success) {
        updateField(id, "image", `/images/menu/${data.imgKey}`);
        setToast({ message: "Image replaced! Auto-saving...", type: "success" });
      } else {
        alert("Upload failed: " + data.error);
      }
    } catch (e) {
      alert("Upload error: " + (e as Error).message);
    }
  };

  if (loading) return <div className="flex items-center justify-center py-12"><Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} /></div>;

  const activeCount = items.filter(i => i.visible).length;

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Section header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5" style={{ color: GREEN }} />
            <h2 className="text-xl font-bold" style={{ color: GREEN }}>Promo Popup</h2>
          </div>
          <p className="text-sm text-gray-500 mt-0.5">
            {items.length} popups · <span className="font-semibold">{activeCount} active</span> (only 1 can be active at a time)
          </p>
        </div>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      {/* Add new popup */}
      <Card className="shadow-md border-0 mb-6">
        <CardHeader className="bg-gray-50/80 rounded-t-lg">
          <CardTitle className="text-base" style={{ color: BROWN }}>Add New Popup</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Title <span className="text-gray-400 font-normal">(optional)</span></Label>
              <Input
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="e.g. Chinese New Year Special"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Description <span className="text-gray-400 font-normal">(optional)</span></Label>
              <Input
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="e.g. 15-17 February 2026, Dine-in Only"
                className="mt-1"
              />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            If title and description are both empty, the popup will just show the image + action buttons (no text block).
          </p>
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={newMakeActive} onCheckedChange={setNewMakeActive} />
              <span className="text-sm">Make this the active popup immediately (will hide all others)</span>
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer text-white text-sm font-semibold shrink-0" style={{ backgroundColor: GREEN }}>
              {uploadingNew ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {uploadingNew ? "Uploading..." : "Upload Image & Add"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) handleAddNew(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Popup list */}
      <Card className="shadow-md border-0">
        <CardHeader className="bg-gray-50/80 rounded-t-lg">
          <CardTitle className="text-base" style={{ color: BROWN }}>
            All Promo Popups ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="space-y-3">
            {items.map((item) => (
              <PromoPopupRow
                key={item.id}
                item={item}
                onSetActive={setActive}
                onToggleVisible={toggleVisible}
                onUpdateField={updateField}
                onDelete={deleteItem}
                onReplaceImage={handleReplaceImage}
              />
            ))}
            {items.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                No promo popups yet. Create one above.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─── Promo Popup Row (single popup card with radio-style visibility) ─── */
function PromoPopupRow({
  item,
  onSetActive,
  onToggleVisible,
  onUpdateField,
  onDelete,
  onReplaceImage,
}: {
  item: PromoPopupItemData;
  onSetActive: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onUpdateField: (id: string, field: "title" | "description" | "image", value: string) => void;
  onDelete: (id: string) => void;
  onReplaceImage: (id: string, file: File) => void;
}) {
  return (
    <div
      className={`rounded-lg border-2 p-3 transition-colors ${
        item.visible
          ? "border-[#1B5E3B] bg-green-50/40"
          : "border-gray-200 bg-white"
      }`}
    >
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Image preview + replace */}
        <div className="shrink-0">
          <div className="relative w-32 h-24 rounded-lg overflow-hidden bg-gray-100 border border-gray-300 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-contain"
              onError={e => { (e.target as HTMLImageElement).style.opacity = "0.2"; }}
            />
          </div>
          <label className="mt-1.5 inline-flex items-center gap-1 px-2 py-1 rounded text-xs cursor-pointer text-white font-medium" style={{ backgroundColor: GREEN }}>
            <ImageIcon className="w-3 h-3" /> Replace
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) onReplaceImage(item.id, f);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {/* Fields */}
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Title</Label>
            <Input
              value={item.title}
              onChange={e => onUpdateField(item.id, "title", e.target.value)}
              placeholder="Popup title"
              className="text-sm mt-0.5"
            />
          </div>
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Description</Label>
            <Input
              value={item.description}
              onChange={e => onUpdateField(item.id, "description", e.target.value)}
              placeholder="Popup description"
              className="text-sm mt-0.5"
            />
          </div>
          <div className="flex items-center gap-2 text-[10px] text-gray-400">
            <Badge variant="outline" className="font-mono px-1.5" style={{ borderColor: GOLD, color: BROWN }}>
              {item.id}
            </Badge>
            <span className="truncate">{item.image}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="shrink-0 flex sm:flex-col items-start sm:items-end gap-2 sm:gap-2">
          {/* Radio-style "Set Active" button */}
          {item.visible ? (
            <button
              type="button"
              onClick={() => onToggleVisible(item.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm"
              style={{ backgroundColor: GREEN }}
              title="Currently active. Click to deactivate."
            >
              <Check className="w-3.5 h-3.5" /> Active
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSetActive(item.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-gray-300 text-gray-600 hover:border-[#1B5E3B] hover:text-[#1B5E3B] transition-colors"
              title="Make this the active popup (will hide all others)"
            >
              <Check className="w-3.5 h-3.5" /> Set Active
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
            title="Delete popup"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Promo Carousel Manager (renamed from old PromoManager) ─── */

function PromoCarouselManager() {
  const [items, setItems] = useState<PromoItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [uploadingNew, setUploadingNew] = useState(false);
  const [newAlt, setNewAlt] = useState("");

  // Auto-save: watches items and PUTs to server after a short debounce.
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<PromoItemData[]>(
    items,
    (data) => apiSaveData("promos", data),
    {
      enabled: !loading,
      delay: 1500,
      onSuccess: () => setToast({ message: "Promo auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("promos");
      if (Array.isArray(data)) setItems(data as PromoItemData[]);
    } catch {
      setToast({ message: "Failed to load promo", type: "error" });
    }
    setLoading(false);
  };

  const toggleVisible = (id: string) => {
    setItems(p => p.map(i => i.id === id ? { ...i, visible: !i.visible } : i));
  };
  const updateAlt = (id: string, alt: string) => {
    setItems(p => p.map(i => i.id === id ? { ...i, alt } : i));
  };
  const deleteItem = (id: string) => {
    if (!confirm("Remove this promo from carousel? (image file stays on server)")) return;
    setItems(prev => {
      const filtered = prev.filter(i => i.id !== id);
      return filtered.sort((a, b) => a.order - b.order).map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems(prev => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const oldIdx = sorted.findIndex(i => i.id === active.id);
      const newIdx = sorted.findIndex(i => i.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const moved = arrayMove(sorted, oldIdx, newIdx);
      return moved.map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  const handleAddNew = async (file: File) => {
    setUploadingNew(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("dishName", newAlt || "promo");
      const res = await fetch("/api/sfy-panel/upload", { method: "POST", headers: authHeaders(), body: fd });
      const data = await res.json();
      if (data.success) {
        setItems(p => {
          const next = [...p, {
            id: `promo_${Date.now()}`,
            src: `/images/menu/${data.imgKey}`,
            alt: newAlt || "Promo",
            visible: true,
            order: p.length + 1,
          }];
          return next.sort((a, b) => a.order - b.order);
        });
        setNewAlt("");
        setToast({ message: "Promo uploaded! Auto-saving...", type: "success" });
      } else {
        alert("Upload failed: " + data.error);
      }
    } catch (e) {
      alert("Upload error: " + (e as Error).message);
    }
    setUploadingNew(false);
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} /></div>;

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>Promo Carousel</h2>
          <p className="text-sm text-gray-500">
            {items.length} promos · {items.filter(i => i.visible).length} visible · {items.filter(i => !i.visible).length} hidden
          </p>
        </div>
        <SaveStatus
          saving={saving}
          hasChanges={hasChanges}
          lastSavedAt={lastSavedAt}
          error={error}
        />
      </div>

      {/* Add new promo */}
      <Card className="shadow-md border-0 mb-6">
        <CardHeader className="bg-gray-50/80 rounded-t-lg">
          <CardTitle className="text-base" style={{ color: BROWN }}>Add New Promo</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
            <div className="flex-1 w-full">
              <Label>Promo Label / Alt Text</Label>
              <Input
                value={newAlt}
                onChange={e => setNewAlt(e.target.value)}
                placeholder="e.g. Chinese New Year Special"
                className="mt-1"
              />
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer text-white text-sm font-semibold shrink-0" style={{ backgroundColor: GREEN }}>
              {uploadingNew ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {uploadingNew ? "Uploading..." : "Upload & Add"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) handleAddNew(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Promo list with DnD */}
      <Card className="shadow-md border-0">
        <CardHeader className="bg-gray-50/80 rounded-t-lg">
          <CardTitle className="text-base" style={{ color: BROWN }}>
            Promo Carousel ({items.length}) — Drag to Reorder
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={[...items].sort((a, b) => a.order - b.order).map(i => i.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {[...items].sort((a, b) => a.order - b.order).map((item) => (
                  <SortablePromoItem
                    key={item.id}
                    item={item}
                    onToggleVisible={toggleVisible}
                    onDelete={deleteItem}
                    onUpdateAlt={updateAlt}
                  />
                ))}
                {items.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    No promos yet. Upload one above to populate the carousel.
                  </div>
                )}
              </div>
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─── Sortable Promo Item (DnD) ─── */
function SortablePromoItem({ item, onToggleVisible, onDelete, onUpdateAlt }: {
  item: PromoItemData;
  onToggleVisible: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateAlt: (id: string, alt: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: item.visible ? 1 : 0.5,
    zIndex: isDragging ? 50 : "auto",
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.15)" : "none",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors bg-white"
    >
      {/* Drag handle — ONLY this is draggable (click + drag here to reorder) */}
      <div {...listeners} className="text-gray-400 hover:text-gray-700 shrink-0 cursor-grab active:cursor-grabbing touch-none">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
      </div>
      {/* Order number */}
      <span className="text-xs text-gray-400 shrink-0 w-6 text-center">{item.order}</span>
      {/* Thumbnail (16:9-ish landscape preview) */}
      <div className="w-24 h-16 rounded-lg overflow-hidden bg-gray-200 shrink-0 border border-gray-300">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.src}
          alt={item.alt}
          className="w-full h-full object-cover"
          onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      </div>
      {/* Alt text + visible toggle */}
      <div className="flex-1 min-w-0">
        <Input
          value={item.alt}
          onChange={e => onUpdateAlt(item.id, e.target.value)}
          className="text-sm h-8"
          placeholder="Promo label"
        />
        <div className="flex items-center gap-4 mt-2">
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
            <Switch checked={item.visible} onCheckedChange={() => onToggleVisible(item.id)} />
            {item.visible ? "Visible" : "Hidden"}
          </label>
          <span className="text-xs text-gray-400 truncate">/promo/{item.src.split("/").pop()}</span>
        </div>
      </div>
      {/* Delete */}
      <button
        onClick={() => onDelete(item.id)}
        className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors shrink-0"
        title="Remove promo"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ─── Sortable Gallery Item (DnD) ─── */
function SortableGalleryItem({ item, onToggleVisible, onToggleSpan, onDelete, onUpdateAlt }: {
  item: GalleryItemData;
  onToggleVisible: (id: string) => void;
  onToggleSpan: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateAlt: (id: string, alt: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: item.visible ? 1 : 0.5,
    zIndex: isDragging ? 50 : "auto",
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.15)" : "none",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors bg-white">
      {/* Drag handle icon — ONLY this is draggable (click + drag here to reorder) */}
      <div {...listeners} className="text-gray-400 hover:text-gray-700 shrink-0 cursor-grab active:cursor-grabbing touch-none">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
      </div>
      {/* Order number */}
      <span className="text-xs text-gray-400 shrink-0 w-6 text-center">{item.order}</span>
      {/* Thumbnail */}
      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 shrink-0 border border-gray-300">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.src} alt={item.alt} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
      </div>
      {/* Alt text + toggles */}
      <div className="flex-1 min-w-0">
        <Input value={item.alt} onChange={e => onUpdateAlt(item.id, e.target.value)} className="text-sm h-8" placeholder="Image description" />
        <div className="flex items-center gap-4 mt-2">
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer"><Switch checked={item.visible} onCheckedChange={() => onToggleVisible(item.id)} />{item.visible ? "Visible" : "Hidden"}</label>
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer"><Switch checked={item.span} onCheckedChange={() => onToggleSpan(item.id)} />Large</label>
        </div>
      </div>
      {/* Delete */}
      <button onClick={() => onDelete(item.id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors shrink-0" title="Remove"><Trash2 className="w-4 h-4" /></button>
    </div>
  );
}

/* ─── Review Manager ─── */

function ReviewManager() {
  const [items, setItems] = useState<ReviewItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  // Form state for new review
  const [form, setForm] = useState<Omit<ReviewItemData, "id" | "visible" | "order">>({
    name: "",
    initials: "",
    color: "#1B5E3B",
    stars: 5,
    date: "",
    text: "",
    localGuide: false,
  });

  // Auto-save
  const { saving, hasChanges, lastSavedAt, error } = useAutoSave<ReviewItemData[]>(
    items,
    (data) => apiSaveData("reviews", data),
    {
      enabled: !loading,
      delay: 1500,
      onSuccess: () => setToast({ message: "Reviews auto-saved", type: "success" }),
      onError: (err) => setToast({ message: err, type: "error" }),
    }
  );

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await apiGetData("reviews");
      if (Array.isArray(data)) setItems(data as ReviewItemData[]);
    } catch {
      setToast({ message: "Failed to load reviews", type: "error" });
    }
    setLoading(false);
  };

  const toggleVisible = (id: string) => {
    setItems(p => p.map(i => i.id === id ? { ...i, visible: !i.visible } : i));
  };
  const toggleLocalGuide = (id: string) => {
    setItems(p => p.map(i => i.id === id ? { ...i, localGuide: !i.localGuide } : i));
  };
  const updateField = <K extends keyof ReviewItemData>(id: string, field: K, value: ReviewItemData[K]) => {
    setItems(p => p.map(i => i.id === id ? { ...i, [field]: value } : i));
  };
  const deleteItem = (id: string) => {
    if (!confirm("Delete this review?")) return;
    setItems(prev => {
      const filtered = prev.filter(i => i.id !== id);
      return filtered.sort((a, b) => a.order - b.order).map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setItems(prev => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const oldIdx = sorted.findIndex(i => i.id === active.id);
      const newIdx = sorted.findIndex(i => i.id === over.id);
      if (oldIdx === -1 || newIdx === -1) return prev;
      const moved = arrayMove(sorted, oldIdx, newIdx);
      return moved.map((item, i) => ({ ...item, order: i + 1 }));
    });
  };

  // Auto-generate initials from name (first letters of first two words)
  const autoInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const submitNew = () => {
    if (!form.name.trim() || !form.text.trim()) {
      alert("Name and review text are required.");
      return;
    }
    const newItem: ReviewItemData = {
      id: `rev_${Date.now()}`,
      name: form.name.trim(),
      initials: (form.initials.trim() || autoInitials(form.name)),
      color: form.color || "#1B5E3B",
      stars: form.stars,
      date: form.date.trim() || new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      text: form.text.trim(),
      localGuide: form.localGuide,
      visible: true,
      order: items.length + 1,
    };
    setItems(prev => [...prev, newItem]);
    // Reset form
    setForm({
      name: "",
      initials: "",
      color: "#1B5E3B",
      stars: 5,
      date: "",
      text: "",
      localGuide: false,
    });
    setShowAddDialog(false);
    setToast({ message: "Review added! Auto-saving...", type: "success" });
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN }} /></div>;

  const sortedItems = [...items].sort((a, b) => a.order - b.order);

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
        <div>
          <h2 className="text-xl font-bold" style={{ color: GREEN }}>Reviews Management</h2>
          <p className="text-sm text-gray-500">
            {items.length} reviews · {items.filter(i => i.visible).length} visible · {items.filter(i => !i.visible).length} hidden
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SaveStatus
            saving={saving}
            hasChanges={hasChanges}
            lastSavedAt={lastSavedAt}
            error={error}
          />
          <Button
            onClick={() => setShowAddDialog(true)}
            className="text-white shadow-sm"
            style={{ backgroundColor: GREEN }}
          >
            <Plus className="w-4 h-4 mr-2" /> Add Review
          </Button>
        </div>
      </div>

      {/* Reviews list with DnD */}
      <Card className="shadow-md border-0">
        <CardHeader className="bg-gray-50/80 rounded-t-lg">
          <CardTitle className="text-base" style={{ color: BROWN }}>
            Customer Reviews ({items.length}) — Drag to Reorder
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={sortedItems.map(i => i.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {sortedItems.map((item) => (
                  <SortableReviewItem
                    key={item.id}
                    item={item}
                    onToggleVisible={toggleVisible}
                    onToggleLocalGuide={toggleLocalGuide}
                    onUpdateField={updateField}
                    onDelete={deleteItem}
                  />
                ))}
                {items.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    No reviews yet. Click "Add Review" to create one.
                  </div>
                )}
              </div>
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>

      {/* Add Review Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Review</DialogTitle>
            <DialogDescription>
              Create a new customer review. It will appear on the homepage reviews section once visible.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Reviewer Name <span className="text-red-500">*</span></Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({
                    ...f,
                    name: e.target.value,
                    initials: f.initials || autoInitials(e.target.value),
                  }))}
                  placeholder="e.g. John Doe"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Initials <span className="text-gray-400 font-normal">(optional, auto-generated)</span></Label>
                <Input
                  value={form.initials}
                  onChange={e => setForm(f => ({ ...f, initials: e.target.value.toUpperCase() }))}
                  placeholder="JD"
                  maxLength={3}
                  className="mt-1"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Stars</Label>
                <Select value={String(form.stars)} onValueChange={v => setForm(f => ({ ...f, stars: Number(v) }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map(s => (
                      <SelectItem key={s} value={String(s)}>{s} ★</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Date</Label>
                <Input
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  placeholder="e.g. Jan 2026"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Avatar Color</Label>
                <div className="flex gap-1.5 mt-1.5">
                  {["#1B5E3B", "#C3272B", "#C9A84C", "#2C1810", "#1877F2", "#7C3AED"].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, color: c }))}
                      className={`w-7 h-7 rounded-full border-2 ${form.color === c ? "border-gray-800" : "border-transparent"}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label>Review Text <span className="text-red-500">*</span></Label>
              <Textarea
                value={form.text}
                onChange={e => setForm(f => ({ ...f, text: e.target.value }))}
                placeholder="What did the customer say?"
                rows={4}
                className="mt-1"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={form.localGuide} onCheckedChange={c => setForm(f => ({ ...f, localGuide: c }))} />
              <span className="text-sm">Google Local Guide badge</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button
              onClick={submitNew}
              disabled={!form.name.trim() || !form.text.trim()}
              className="text-white"
              style={{ backgroundColor: GREEN }}
            >
              Add Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─── Sortable Review Item (DnD) ─── */
function SortableReviewItem({
  item,
  onToggleVisible,
  onToggleLocalGuide,
  onUpdateField,
  onDelete,
}: {
  item: ReviewItemData;
  onToggleVisible: (id: string) => void;
  onToggleLocalGuide: (id: string) => void;
  onUpdateField: <K extends keyof ReviewItemData>(id: string, field: K, value: ReviewItemData[K]) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: item.visible ? 1 : 0.5,
    zIndex: isDragging ? 50 : "auto",
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.15)" : "none",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors bg-white"
    >
      {/* Drag handle — ONLY this is draggable (click + drag here to reorder) */}
      <div {...listeners} className="text-gray-400 hover:text-gray-700 shrink-0 mt-1 cursor-grab active:cursor-grabbing touch-none">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
      </div>
      {/* Order number */}
      <span className="text-xs text-gray-400 shrink-0 w-6 text-center mt-1">{item.order}</span>
      {/* Avatar */}
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 mt-0.5"
        style={{ backgroundColor: item.color }}
      >
        {item.initials}
      </div>
      {/* Fields */}
      <div className="flex-1 min-w-0 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Name</Label>
            <Input
              value={item.name}
              onChange={e => onUpdateField(item.id, "name", e.target.value)}
              className="text-sm h-8 mt-0.5"
              placeholder="Reviewer name"
            />
          </div>
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Date</Label>
            <Input
              value={item.date}
              onChange={e => onUpdateField(item.id, "date", e.target.value)}
              className="text-sm h-8 mt-0.5"
              placeholder="e.g. Jan 2026"
            />
          </div>
          <div>
            <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Stars</Label>
            <Select value={String(item.stars)} onValueChange={v => onUpdateField(item.id, "stars", Number(v))}>
              <SelectTrigger className="text-sm h-8 mt-0.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[5, 4, 3, 2, 1].map(s => (
                  <SelectItem key={s} value={String(s)}>{s} ★</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Review Text</Label>
          <AutoGrowTextarea
            value={item.text}
            onChange={v => onUpdateField(item.id, "text", v)}
            rows={3}
            placeholder="Customer review text..."
          />
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
            <Switch checked={item.visible} onCheckedChange={() => onToggleVisible(item.id)} />
            {item.visible ? "Visible" : "Hidden"}
          </label>
          <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
            <Switch checked={item.localGuide} onCheckedChange={() => onToggleLocalGuide(item.id)} />
            Local Guide
          </label>
          <Badge variant="outline" className="font-mono text-[10px] px-1.5" style={{ borderColor: GOLD, color: BROWN }}>
            {item.id}
          </Badge>
          {/* Quick color picker */}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-gray-500">Avatar:</span>
            {["#1B5E3B", "#C3272B", "#C9A84C", "#2C1810", "#1877F2", "#7C3AED"].map(c => (
              <button
                key={c}
                type="button"
                onClick={() => onUpdateField(item.id, "color", c)}
                className={`w-5 h-5 rounded-full border ${item.color === c ? "border-gray-800 ring-1 ring-gray-400" : "border-gray-300"}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>
      </div>
      {/* Delete */}
      <button
        onClick={() => onDelete(item.id)}
        className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors shrink-0 mt-1"
        title="Delete review"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
