import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  PackagePlus, 
  PackageMinus, 
  ClipboardList, 
  FileText, 
  Plus, 
  Trash2, 
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Download,
  Search,
  Store,
  Calendar,
  X,
  BarChart3,
  RefreshCw,
  Edit,
  RotateCcw,
  PlusCircle,
  LogOut
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import * as ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
interface Store {
  id: string;
  name: string;
}

interface Product {
  id: number;
  model_no: string;
  category_id: number;
  leather_category_id: number;
  leather_type_id: number;
  leather_colour_id: number;
  item_colour_id: number;
  rdp: number;
  image_url: string;
  spec2?: string;
  category_name?: string;
  leather_category_name?: string;
  leather_type_name?: string;
  leather_colour_name?: string;
  item_colour_name?: string;
}

interface Category {
  id: number;
  name: string;
}

interface InventoryItem {
  store_id: string;
  product_id: number;
  quantity: number;
  product_name: string;
  size: string;
  image_url: string;
  store_name: string;
}

interface Booking {
  id: number;
  from_store_id: string;
  to_store_id: string;
  product_id: number;
  quantity: number;
  status: string;
  booking_date: string;
  delivery_date: string;
  product_name: string;
  size: string;
  image_url: string;
  from_store_name: string;
  to_store_name: string;
  client_name?: string;
  salesperson_name?: string;
  category_name?: string;
  leather_colour_name?: string;
  leather_type_name?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "stock-in" | "direct-sale" | "branch-transfer" | "bookings" | "products" | "categories" | "leather-categories" | "leather-types" | "leather-colours" | "item-colours" | "branch-stock-report" | "debug">("dashboard");
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Categories state
  const [productCategories, setProductCategories] = useState<Category[]>([]);
  const [leatherCategories, setLeatherCategories] = useState<Category[]>([]);
  const [leatherTypes, setLeatherTypes] = useState<Category[]>([]);
  const [leatherColours, setLeatherColours] = useState<Category[]>([]);
  const [itemColours, setItemColours] = useState<Category[]>([]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    console.log("System: Starting data fetch...");
    setLoading(true);
    try {
      const endpoints = [
        "/api/stores",
        "/api/products",
        "/api/inventory",
        "/api/bookings",
        "/api/product-categories",
        "/api/leather-categories",
        "/api/leather-types",
        "/api/leather-colours",
        "/api/item-colours"
      ];

      const responses = await Promise.all(endpoints.map(url => 
        fetch(url).catch(err => {
          console.error(`Network error for ${url}:`, err);
          return { ok: false, statusText: err.message, url } as Response;
        })
      ));
      
      const errors = responses.filter(r => !r.ok);
      if (errors.length > 0) {
        const errorMsgs = errors.map(r => `${r.url}: ${r.statusText}`).join("\n");
        throw new Error(`API Errors:\n${errorMsgs}`);
      }

      const results = await Promise.all(responses.map(r => r.json()));
      const [s, p, inv, b, pc, lc, lt, lcol, icol] = results;

      console.log("System: Data fetch complete.");
      console.table({
        stores: s.length,
        products: p.length,
        inventory: inv.length,
        bookings: b.length,
        productCategories: pc.length
      });

      setStores(s);
      setProducts(p);
      setInventory(inv);
      setBookings(b);
      setProductCategories(pc);
      setLeatherCategories(lc);
      setLeatherTypes(lt);
      setLeatherColours(lcol);
      setItemColours(icol);
    } catch (e: any) {
      console.error("System: Fetch failed", e);
      alert(`CRITICAL ERROR: ${e.message}\n\nPlease check if the server is running or try 'Reset Database' in Debug Mode.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex font-sans text-[#141414]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#141414] text-white flex flex-col border-r border-[#141414]">
        <div className="p-8 border-b border-white/10">
          <h1 className="text-2xl font-bold tracking-tighter italic font-serif">InfinityStock</h1>
          <p className="text-[10px] uppercase tracking-[0.2em] opacity-50 mt-1">Inventory Management</p>
        </div>
        
        <nav className="flex-1 py-8 space-y-2 px-4 overflow-y-auto">
          <div className="px-4 mb-2 text-[10px] uppercase tracking-widest font-bold opacity-30">Inventory</div>
          <SidebarLink 
            active={activeTab === "dashboard"} 
            onClick={() => setActiveTab("dashboard")} 
            icon={<LayoutDashboard size={18} />} 
            label="Main Report" 
          />
          <SidebarLink 
            active={activeTab === "stock-in"} 
            onClick={() => setActiveTab("stock-in")} 
            icon={<PackagePlus size={18} />} 
            label="Stock In" 
          />
          <SidebarLink 
            active={activeTab === "direct-sale"} 
            onClick={() => setActiveTab("direct-sale")} 
            icon={<PackageMinus size={18} />} 
            label="Direct Sale" 
          />
          <SidebarLink 
            active={activeTab === "branch-transfer"} 
            onClick={() => setActiveTab("branch-transfer")} 
            icon={<RotateCcw size={18} />} 
            label="Branch Transfer" 
          />
          <SidebarLink 
            active={activeTab === "bookings"} 
            onClick={() => setActiveTab("bookings")} 
            icon={<ClipboardList size={18} />} 
            label="Booking TRF" 
          />
          
          <div className="px-4 mt-6 mb-2 text-[10px] uppercase tracking-widest font-bold opacity-30">Reports</div>
          <SidebarLink 
            active={activeTab === "branch-stock-report"} 
            onClick={() => setActiveTab("branch-stock-report")} 
            icon={<BarChart3 size={18} />} 
            label="Branch Stock Report" 
          />
          <SidebarLink 
            active={activeTab === "direct-sale-report"} 
            onClick={() => setActiveTab("direct-sale-report")} 
            icon={<FileText size={18} />} 
            label="Direct Sale Report" 
          />
          
          <div className="px-4 mt-6 mb-2 text-[10px] uppercase tracking-widest font-bold opacity-30">Product Setup</div>
          <SidebarLink 
            active={activeTab === "products"} 
            onClick={() => setActiveTab("products")} 
            icon={<Plus size={18} />} 
            label="Add Product" 
          />
          <SidebarLink 
            active={activeTab === "categories"} 
            onClick={() => setActiveTab("categories")} 
            icon={<FileText size={18} />} 
            label="Product Category" 
          />
          <SidebarLink 
            active={activeTab === "leather-categories"} 
            onClick={() => setActiveTab("leather-categories")} 
            icon={<FileText size={18} />} 
            label="Leather Category" 
          />
          <SidebarLink 
            active={activeTab === "leather-types"} 
            onClick={() => setActiveTab("leather-types")} 
            icon={<FileText size={18} />} 
            label="Leather Type" 
          />
          <SidebarLink 
            active={activeTab === "leather-colours"} 
            onClick={() => setActiveTab("leather-colours")} 
            icon={<FileText size={18} />} 
            label="Colour Code" 
          />
          <SidebarLink 
            active={activeTab === "item-colours"} 
            onClick={() => setActiveTab("item-colours")} 
            icon={<FileText size={18} />} 
            label="Item Colour" 
          />

          <div className="mt-auto pt-8">
            <SidebarLink 
              active={activeTab === "debug"} 
              onClick={() => setActiveTab("debug")} 
              icon={<Search size={18} />} 
              label="Debug Mode" 
            />
          </div>
        </nav>

        <div className="p-8 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold">AD</div>
            <div>
              <p className="text-xs font-medium">Admin User</p>
              <p className="text-[10px] opacity-50">vn0927337@gmail.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="h-20 bg-white border-b border-[#141414]/5 flex items-center justify-between px-12 sticky top-0 z-10">
          <h2 className="text-xl font-medium tracking-tight">
            {activeTab === "dashboard" && "Inventory Report"}
            {activeTab === "stock-in" && "Stock In (Purchase)"}
            {activeTab === "direct-sale" && "Direct Sale"}
            {activeTab === "branch-transfer" && "Branch Transfer"}
            {activeTab === "bookings" && "Booking TRF"}
            {activeTab === "products" && "Product Catalog"}
            {activeTab === "branch-stock-report" && "Branch Stock Report"}
          </h2>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F5F5F0] rounded-full">
              <div className={cn("w-2 h-2 rounded-full", loading ? "bg-yellow-400 animate-pulse" : "bg-emerald-400")} />
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">
                {loading ? "Syncing..." : "System Online"}
              </span>
            </div>
            <button 
              onClick={fetchData}
              disabled={loading}
              className={cn(
                "p-2 rounded-lg hover:bg-[#F5F5F0] transition-all",
                loading && "animate-spin opacity-50"
              )}
              title="Refresh Data"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </header>

        <div className="p-12">
          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <BranchStockReport stores={stores} />
            )}

            {activeTab === "stock-in" && (
              <StockInForm stores={stores} products={products} onComplete={fetchData} />
            )}

            {activeTab === "direct-sale" && (
              <StockOutForm type="SALE" stores={stores} products={products} onComplete={fetchData} />
            )}

            {activeTab === "branch-transfer" && (
              <StockOutForm type="TRANSFER" stores={stores} products={products} onComplete={fetchData} />
            )}

            {activeTab === "bookings" && (
              <BookingTRFForm stores={stores} products={products} onComplete={fetchData} />
            )}

            {activeTab === "products" && (
              <ProductManager 
                products={products} 
                categories={productCategories}
                leatherCategories={leatherCategories}
                leatherTypes={leatherTypes}
                leatherColours={leatherColours}
                itemColours={itemColours}
                onComplete={fetchData} 
              />
            )}

            {activeTab === "categories" && <CategoryManager title="Product Category" apiEndpoint="product-categories" items={productCategories} onComplete={fetchData} />}
            {activeTab === "leather-categories" && <CategoryManager title="Leather Category" apiEndpoint="leather-categories" items={leatherCategories} onComplete={fetchData} />}
            {activeTab === "leather-types" && <CategoryManager title="Leather Type" apiEndpoint="leather-types" items={leatherTypes} onComplete={fetchData} />}
            {activeTab === "leather-colours" && <CategoryManager title="Colour Code" apiEndpoint="leather-colours" items={leatherColours} onComplete={fetchData} />}
            {activeTab === "item-colours" && <CategoryManager title="Item Colour" apiEndpoint="item-colours" items={itemColours} onComplete={fetchData} />}
            
            {activeTab === "branch-stock-report" && (
              <BranchStockReport stores={stores} />
            )}

            {activeTab === "direct-sale-report" && (
              <DirectSaleReport />
            )}

            {activeTab === "debug" && (
              <div className="space-y-8">
                <div className="bg-white p-8 rounded-2xl border border-red-200 shadow-sm">
                  <h3 className="text-lg font-bold text-red-600 mb-4">System Debug Info</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-[10px] uppercase font-bold opacity-40">Stores</p>
                      <p className="text-2xl font-bold">{stores.length}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-[10px] uppercase font-bold opacity-40">Products</p>
                      <p className="text-2xl font-bold">{products.length}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-[10px] uppercase font-bold opacity-40">Categories</p>
                      <p className="text-2xl font-bold">{productCategories.length}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-[10px] uppercase font-bold opacity-40">Inventory</p>
                      <p className="text-2xl font-bold">{inventory.length}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <button 
                      onClick={async () => {
                        if(confirm("This will clear ALL data. Are you sure?")) {
                          await fetch("/api/debug/reset", { method: "POST" });
                          fetchData();
                        }
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold uppercase"
                    >
                      Reset Database
                    </button>
                  </div>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function SidebarLink({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
        active 
          ? "bg-white text-[#141414] shadow-lg shadow-white/5" 
          : "text-white/60 hover:text-white hover:bg-white/5"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-2xl" }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode, maxWidth?: string }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn("bg-white rounded-2xl shadow-2xl w-full overflow-hidden", maxWidth)}
      >
        <div className="px-6 py-4 border-b border-[#141414]/5 flex items-center justify-between bg-[#F5F5F0]/50">
          <h3 className="text-sm font-bold uppercase tracking-widest opacity-50">{title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-black/5 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

function BranchStockReport({ stores }: { stores: Store[] }) {
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const isWithinLast3Months = (dateString: string) => {
    const date = new Date(dateString);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    return date >= threeMonthsAgo;
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reports/branch-stock");
      setReportData(await res.json());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const filteredData = reportData.filter(item => {
    const matchesSearch = item.model_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.category_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (branchFilter === "all") return matchesSearch;
    
    // If a specific branch is selected, we only show items that have stock in that branch
    return matchesSearch && (item.branchStock[branchFilter] > 0);
  });

  const exportToPDF = () => {
    const doc = new jsPDF("l", "mm", "a4");
    
    doc.setFontSize(18);
    doc.setTextColor(230, 30, 42); // Red color
    doc.text("BRANCH STOCK REPORT", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);

    const tableHeaders = [
      "#", 
      "Image",
      "Item Name(Spec 2)", 
      "Prod Cate", 
      "Colour Code", 
      "Leather Type",
      ...stores.map(s => s.name),
      "BOOKED",
      "Total"
    ];

    const tableData = filteredData.map((item, idx) => [
      idx + 1,
      "", // Image placeholder for PDF
      `${item.model_no}${item.spec2 ? ' / ' + item.spec2 : ''}`,
      item.category_name || "NA",
      item.leather_colour_name || "NA",
      item.leather_type_name || "NA",
      ...stores.map(s => item.branchStock[s.id] || 0),
      item.bookedCount || 0,
      Object.values(item.branchStock).reduce((a: any, b: any) => a + b, 0) + (item.bookedCount || 0)
    ]);

    autoTable(doc, {
      startY: 35,
      head: [tableHeaders],
      body: tableData,
      theme: "striped",
      headStyles: { fillColor: [20, 20, 20], textColor: [255, 255, 255] },
      styles: { fontSize: 8 },
    });

    doc.save(`Branch_Stock_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Branch Stock Report");

    // Add headers
    const headers = [
      "#", 
      "Item Name(Spec 2)", 
      "Prod Cate", 
      "Colour Code", 
      "Leather Type",
      ...stores.map(s => s.name),
      "BOOKED",
      "Total"
    ];
    worksheet.addRow(headers);

    // Add data
    filteredData.forEach((item, idx) => {
      const row = [
        idx + 1,
        `${item.model_no}${item.spec2 ? ' / ' + item.spec2 : ''}`,
        item.category_name || "NA",
        item.leather_colour_name || "NA",
        item.leather_type_name || "NA",
        ...stores.map(s => item.branchStock[s.id] || 0),
        item.bookedCount || 0,
        Object.values(item.branchStock).reduce((a: any, b: any) => a + b, 0) + (item.bookedCount || 0)
      ];
      worksheet.addRow(row);
    });

    // Styling
    worksheet.getRow(1).font = { bold: true };
    worksheet.columns.forEach(column => {
      column.width = 20;
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `Branch_Stock_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header with Title and Export */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm">
        <h2 className="text-xl font-bold text-[#E61E2A] uppercase tracking-tight">Branch Stock Report</h2>
        <div className="flex gap-2">
          <button 
            onClick={exportToExcel}
            className="flex items-center gap-2 bg-[#141414] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-opacity-90 transition-all"
          >
            <Download size={16} />
            Export to Excel
          </button>
          <button 
            onClick={exportToPDF}
            className="flex items-center gap-2 bg-[#337AB7] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-opacity-90 transition-all"
          >
            <FileText size={16} />
            Export to PDF
          </button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm">
        <div className="w-full md:w-64">
          <select 
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            className="w-full px-4 py-2 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 text-sm outline-none"
          >
            <option value="all">✖ Branch - All</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="relative flex-1">
          <input 
            type="text" 
            placeholder="search by" 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 text-sm outline-none"
          />
        </div>
        <div className="flex items-center gap-3 px-4 bg-[#F5F5F0] rounded-xl border border-[#141414]/10">
          <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Unhide Completed</label>
          <input 
            type="checkbox"
            checked={showCompleted}
            onChange={e => setShowCompleted(e.target.checked)}
            className="w-4 h-4 accent-[#E61E2A] cursor-pointer"
          />
        </div>
        <button 
          onClick={fetchReport}
          className="bg-[#337AB7] text-white px-8 py-2 rounded-lg text-sm font-medium hover:bg-opacity-90 transition-all"
        >
          Search
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              <tr className="border-bottom border-[#141414]/5 bg-[#F5F5F0]/50">
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">#</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Image</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Item Name(Spec 2)</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Prod Cate</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Colour Code</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Leather Type</th>
                {stores.map(store => (
                  <th key={store.id} className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80 text-center">{store.name}</th>
                ))}
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80 text-center">BOOKED</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80 text-center">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {filteredData.map((item, idx) => {
                const totalStock = (Object.values(item.branchStock).reduce((a: any, b: any) => a + b, 0) as number) + (item.bookedCount || 0);
                return (
                  <tr key={item.id} className="hover:bg-[#F5F5F0]/30 transition-colors">
                    <td className="px-4 py-4 text-xs opacity-50">{idx + 1}</td>
                    <td className="px-4 py-4">
                      <button 
                        onClick={() => setPreviewImage(item.image_url)}
                        className="w-16 h-12 rounded bg-[#F5F5F0] overflow-hidden border border-[#141414]/5 hover:scale-110 transition-transform"
                      >
                        {item.image_url && <img src={item.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold">{item.model_no}</span>
                        {item.spec2 && <span className="text-[10px] opacity-60 italic">{item.spec2}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-[10px] uppercase font-medium opacity-60">{item.category_name || "NA"}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-[10px] uppercase font-medium opacity-60">{item.leather_colour_name || "NA"}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-[10px] uppercase font-medium opacity-60">{item.leather_type_name || "NA"}</span>
                    </td>
                    {stores.map(store => (
                      <td key={store.id} className="px-4 py-4 text-center">
                        <span className={cn(
                          "text-xs font-bold",
                          (item.branchStock[store.id] || 0) === 0 ? "opacity-20" : ""
                        )}>
                          {item.branchStock[store.id] || 0}
                        </span>
                      </td>
                    ))}
                    <td className="px-4 py-4 text-center">
                      {item.bookedCount > 0 ? (
                        <button 
                          onClick={() => setSelectedBooking(item)}
                          className="flex items-center justify-center gap-1 mx-auto text-red-500 hover:scale-110 transition-transform"
                        >
                          <span className="text-xs font-bold">{item.bookedCount}</span>
                          <LogOut size={14} className="rotate-180" />
                        </button>
                      ) : (
                        <span className="text-xs opacity-20">0</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className="text-xs font-bold text-[#141414]">{totalStock}</span>
                    </td>
                  </tr>
                );
              })}
              {filteredData.length === 0 && !loading && (
                <tr>
                  <td colSpan={8 + stores.length} className="px-6 py-12 text-center opacity-30 text-sm">No products found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Image Preview Modal */}
      <AnimatePresence>
        {previewImage && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
            >
              <button 
                onClick={() => setPreviewImage(null)}
                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors z-10"
              >
                <X size={24} />
              </button>
              <img src={previewImage} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Modal 
        isOpen={!!selectedBooking} 
        onClose={() => setSelectedBooking(null)}
        title="Booking Details"
        maxWidth="max-w-[95vw]"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-full">
            <thead>
              <tr className="border-b border-[#141414]/10 bg-[#F5F5F0]/50">
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">#</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Image</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Item Name</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Category</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Colour</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Type</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Location</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Client</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Salesperson</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Qty</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Booking Date</th>
                <th className="px-4 py-3 text-[10px] uppercase font-bold opacity-50">Dispatch Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {selectedBooking?.bookingDetails
                .filter((detail: any) => {
                  const isRecent = isWithinLast3Months(detail.createdAt);
                  if (!isRecent) return false;
                  if (showCompleted) return true;
                  return detail.status === 'ACCEPTED';
                })
                .map((detail: any, idx: number) => (
                <tr key={idx} className="text-xs hover:bg-[#F5F5F0]/30 transition-colors">
                  <td className="px-4 py-3 opacity-50">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="w-10 h-8 rounded bg-gray-100 overflow-hidden">
                      {selectedBooking.image_url && <img src={selectedBooking.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-bold">{selectedBooking.model_no}</td>
                  <td className="px-4 py-3 opacity-60">{selectedBooking.category_name}</td>
                  <td className="px-4 py-3 opacity-60">{selectedBooking.leather_colour_name}</td>
                  <td className="px-4 py-3 opacity-60">{selectedBooking.leather_type_name}</td>
                  <td className="px-4 py-3 font-bold uppercase">{detail.branch}</td>
                  <td className="px-4 py-3 font-medium">{detail.clientName || "N/A"}</td>
                  <td className="px-4 py-3 font-medium">{detail.salespersonName || "N/A"}</td>
                  <td className="px-4 py-3 font-bold">{detail.qty}</td>
                  <td className="px-4 py-3 opacity-60">{detail.date}</td>
                  <td className="px-4 py-3 opacity-60">{detail.deliveryDate || "N/A"}</td>
                </tr>
              ))}
              {(!selectedBooking?.bookingDetails || selectedBooking.bookingDetails.length === 0) && (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center opacity-30 italic">No booking details available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </motion.div>
  );
}

function DirectSaleReport() {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const isWithinLast3Months = (dateString: string) => {
    const date = new Date(dateString);
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    return date >= threeMonthsAgo;
  };

  const fetchSales = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reports/direct-sales");
      const data = await res.json();
      // Apply 3-month filter
      setSales(data.filter((sale: any) => isWithinLast3Months(sale.created_at)));
    } catch (e) {
      console.error("Error fetching sales:", e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSales();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm flex justify-between items-center">
        <h2 className="text-xl font-bold text-[#141414] uppercase tracking-tight">Direct Sale Report</h2>
        <button 
          onClick={fetchSales}
          className="p-2 rounded-lg hover:bg-[#F5F5F0] transition-all"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="border-bottom border-[#141414]/5 bg-[#F5F5F0]/50">
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">S.No.</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Image</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Product Category</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Colour Code</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Leather Type</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Store Location</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Client Name</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Salesperson</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Qty</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-80">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {sales.map((sale, idx) => (
                <tr key={sale.id} className="hover:bg-[#F5F5F0]/30 transition-colors">
                  <td className="px-4 py-4 text-xs opacity-50">{idx + 1}</td>
                  <td className="px-4 py-4">
                    <button 
                      onClick={() => setPreviewImage(sale.image_url)}
                      className="w-16 h-12 rounded bg-[#F5F5F0] overflow-hidden border border-[#141414]/5 hover:scale-110 transition-transform"
                    >
                      {sale.image_url && <img src={sale.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                    </button>
                  </td>
                  <td className="px-4 py-4 text-xs font-medium">{sale.category_name || "NA"}</td>
                  <td className="px-4 py-4 text-xs font-medium">{sale.leather_colour_name || "NA"}</td>
                  <td className="px-4 py-4 text-xs font-medium">{sale.leather_type_name || "NA"}</td>
                  <td className="px-4 py-4 text-xs font-bold uppercase">{sale.store_name}</td>
                  <td className="px-4 py-4 text-xs font-medium">{sale.client_name || "N/A"}</td>
                  <td className="px-4 py-4 text-xs font-medium">{sale.salesperson_name || "N/A"}</td>
                  <td className="px-4 py-4 text-xs font-bold">{sale.quantity}</td>
                  <td className="px-4 py-4 text-xs opacity-60">
                    {new Date(sale.created_at).toLocaleDateString('en-GB')}
                  </td>
                </tr>
              ))}
              {sales.length === 0 && !loading && (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center opacity-30 text-sm">No sales records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Image Preview Modal */}
      <AnimatePresence>
        {previewImage && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
            >
              <button 
                onClick={() => setPreviewImage(null)}
                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors z-10"
              >
                <X size={24} />
              </button>
              <img src={previewImage} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function ProductManager({ products, categories, leatherCategories, leatherTypes, leatherColours, itemColours, onComplete }: { 
  products: Product[], 
  categories: Category[],
  leatherCategories: Category[],
  leatherTypes: Category[],
  leatherColours: Category[],
  itemColours: Category[],
  onComplete: () => void 
}) {
  const [formData, setFormData] = useState({ 
    model_no: "", 
    category_id: "", 
    leather_category_id: "", 
    leather_type_id: "", 
    leather_colour_id: "", 
    item_colour_id: "", 
    rdp: 0,
    spec2: ""
  });
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        model_no: editingProduct.model_no,
        category_id: editingProduct.category_id?.toString() || "",
        leather_category_id: editingProduct.leather_category_id?.toString() || "",
        leather_type_id: editingProduct.leather_type_id?.toString() || "",
        leather_colour_id: editingProduct.leather_colour_id?.toString() || "",
        item_colour_id: editingProduct.item_colour_id?.toString() || "",
        rdp: editingProduct.rdp,
        spec2: editingProduct.spec2 || ""
      });
    } else {
      resetForm();
    }
  }, [editingProduct]);

  const resetForm = () => {
    setFormData({ 
      model_no: "", 
      category_id: "", 
      leather_category_id: "", 
      leather_type_id: "", 
      leather_colour_id: "", 
      item_colour_id: "", 
      rdp: 0,
      spec2: ""
    });
    setImage(null);
    setEditingProduct(null);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("System: Submitting product form...", formData);
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          data.append(key, value.toString());
        }
      });
      if (image) {
        console.log("System: Appending image file:", image.name);
        data.append("image", image);
      }

      const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products";
      const method = editingProduct ? "PUT" : "POST";

      const res = await fetch(url, {
        method: method,
        body: data
      });

      if (res.ok) {
        console.log(`System: Product ${editingProduct ? "updated" : "added"} successfully`);
        resetForm();
        onComplete();
        alert(`Product ${editingProduct ? "updated" : "added"} successfully!`);
      } else {
        const err = await res.json();
        console.error("System: Product operation failed", err);
        alert(`Error: ${err.error || "Failed to process product"}`);
      }
    } catch (err) {
      console.error("System: Network error processing product", err);
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        onComplete();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || "Failed to delete product"}`);
      }
    } catch (err) {
      alert("Network error. Please try again.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Form */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white p-8 rounded-2xl border border-[#141414]/5 shadow-sm h-fit"
      >
        <h3 className="text-lg font-bold uppercase tracking-widest mb-6 opacity-30">
          {editingProduct ? "Edit Product" : "Add Product"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Model No.:</label>
            <input 
              required
              type="text" 
              placeholder="Enter Model Number"
              value={formData.model_no}
              onChange={e => setFormData({...formData, model_no: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Product Category:</label>
            <select 
              required
              value={formData.category_id}
              onChange={e => setFormData({...formData, category_id: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            >
              <option value="">Select Category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {categories.length === 0 && <p className="text-[9px] text-red-500 italic">No categories found. Please add one first.</p>}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Leather Category:</label>
            <select 
              required
              value={formData.leather_category_id}
              onChange={e => setFormData({...formData, leather_category_id: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            >
              <option value="">Select Leather Category</option>
              {leatherCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Leather Type:</label>
            <select 
              required
              value={formData.leather_type_id}
              onChange={e => setFormData({...formData, leather_type_id: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            >
              <option value="">Select Leather Type</option>
              {leatherTypes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Colour Code:</label>
            <select 
              required
              value={formData.leather_colour_id}
              onChange={e => setFormData({...formData, leather_colour_id: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            >
              <option value="">Select Colour Code</option>
              {leatherColours.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Item Colour:</label>
            <select 
              required
              value={formData.item_colour_id}
              onChange={e => setFormData({...formData, item_colour_id: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            >
              <option value="">Select Item Colour</option>
              {itemColours.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">RDP:</label>
            <input 
              type="number" 
              step="0.01"
              value={formData.rdp}
              onChange={e => {
                const val = parseFloat(e.target.value);
                setFormData({...formData, rdp: isNaN(val) ? 0 : val});
              }}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">SPEC 2:</label>
            <input 
              type="text" 
              placeholder="Enter Specifications"
              value={formData.spec2}
              onChange={e => setFormData({...formData, spec2: e.target.value})}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-sm focus:ring-2 focus:ring-red-500/20 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">Product Image:</label>
            <input 
              required={!editingProduct}
              type="file" 
              accept="image/*"
              onChange={e => setImage(e.target.files?.[0] || null)}
              className="w-full text-xs"
            />
            {(image || (editingProduct && editingProduct.image_url)) && (
              <div className="mt-2 w-full h-32 rounded-lg bg-gray-100 overflow-hidden border border-dashed border-gray-300">
                <img 
                  src={image ? URL.createObjectURL(image) : editingProduct?.image_url} 
                  className="w-full h-full object-contain" 
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-4">
            <button 
              disabled={loading}
              type="submit"
              className="flex-1 bg-[#E61E2A] text-white py-3 rounded-lg font-bold uppercase tracking-widest text-[10px] hover:bg-opacity-90 transition-all disabled:opacity-50"
            >
              {loading ? (editingProduct ? "Updating..." : "Adding...") : (editingProduct ? "Update Product" : "Add Product")}
            </button>
            <button 
              type="button"
              onClick={resetForm}
              className="px-4 bg-gray-200 text-gray-700 py-3 rounded-lg font-bold uppercase tracking-widest text-[10px] hover:bg-gray-300 transition-all"
              title="Reset Form"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </form>
      </motion.div>

      {/* List */}
      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="lg:col-span-2 bg-white rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden"
      >
        <div className="p-6 border-b border-[#141414]/5 flex justify-between items-center">
          <h3 className="text-lg font-bold uppercase tracking-widest opacity-30">Product List</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-bottom border-[#141414]/5 bg-[#F5F5F0]/50">
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Sl. No.</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Image</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Model No.</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Category</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Leather</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Type</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Colour Code</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Item Colour</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">RDP</th>
                <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {products.map((p, idx) => (
                <tr key={p.id} className="hover:bg-[#F5F5F0]/30 text-xs">
                  <td className="px-4 py-3">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <div className="w-10 h-10 rounded bg-[#F5F5F0] overflow-hidden border border-[#141414]/5">
                      {p.image_url && <img src={p.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">{p.model_no}</td>
                  <td className="px-4 py-3 opacity-60 text-[10px]">{p.category_name}</td>
                  <td className="px-4 py-3 opacity-60 text-[10px]">{p.leather_category_name}</td>
                  <td className="px-4 py-3 opacity-60 text-[10px]">{p.leather_type_name}</td>
                  <td className="px-4 py-3 opacity-60 text-[10px]">{p.leather_colour_name}</td>
                  <td className="px-4 py-3 opacity-60 text-[10px]">{p.item_colour_name}</td>
                  <td className="px-4 py-3 font-mono text-[10px]">{p.rdp}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button 
                        onClick={() => setEditingProduct(p)}
                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded transition-colors"
                        title="Edit Product"
                      >
                        <Edit size={14} />
                      </button>
                      <button 
                        onClick={() => handleDelete(p.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                        title="Delete Product"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}

function CategoryManager({ title, apiEndpoint, items, onComplete }: { title: string, apiEndpoint: string, items: Category[], onComplete: () => void }) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    console.log(`System: Adding ${title}:`, name.trim());
    setLoading(true);
    try {
      const res = await fetch(`/api/${apiEndpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() })
      });
      if (res.ok) {
        console.log(`System: ${title} added successfully`);
        setName("");
        onComplete();
        alert(`${title} added successfully!`);
      } else {
        const err = await res.json();
        console.error(`System: Failed to add ${title}`, err);
        alert(`Error: ${err.error || "Failed to add item"}`);
      }
    } catch (err) {
      console.error(`System: Network error adding ${title}`, err);
      alert("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure?")) return;
    try {
      const res = await fetch(`/api/${apiEndpoint}/${id}`, { method: "DELETE" });
      if (res.ok) {
        onComplete();
      } else {
        const err = await res.json();
        alert(`Error: ${err.error || "Failed to delete item"}`);
      }
    } catch (err) {
      alert("Network error. Please try again.");
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white p-8 rounded-2xl border border-[#141414]/5 shadow-sm h-fit"
      >
        <h3 className="text-lg font-bold uppercase tracking-widest mb-6 opacity-30">{title}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold opacity-50">{title} Name</label>
            <input 
              required
              type="text" 
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border-none text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button 
              disabled={loading}
              type="submit"
              className="bg-[#00A65A] text-white px-6 py-2 rounded font-bold uppercase tracking-widest text-[10px] hover:bg-opacity-90 transition-all"
            >
              Add
            </button>
            <button 
              type="button"
              onClick={() => setName("")}
              className="bg-[#F39C12] text-white px-6 py-2 rounded font-bold uppercase tracking-widest text-[10px] hover:bg-opacity-90 transition-all"
            >
              Reset
            </button>
          </div>
        </form>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden"
      >
        <div className="p-6 border-b border-[#141414]/5">
          <h3 className="text-lg font-bold uppercase tracking-widest opacity-30">{title} List</h3>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-bottom border-[#141414]/5 bg-[#F5F5F0]/50">
              <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50">Category Name</th>
              <th className="px-4 py-3 text-[9px] uppercase font-bold opacity-50 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141414]/5">
            {items.map(item => (
              <tr key={item.id} className="hover:bg-[#F5F5F0]/30 text-xs">
                <td className="px-4 py-3">{item.name}</td>
                <td className="px-4 py-3 text-right">
                  <button 
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
}

function StockInForm({ stores, products, onComplete }: { stores: Store[], products: Product[], onComplete: () => void }) {
  const [formData, setFormData] = useState({ 
    store_id: "", 
    product_id: "", 
    quantity: 0,
    date: new Date().toISOString().split('T')[0],
    remarks: ""
  });
  const [loading, setLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const selectedProduct = products.find(p => p.id === parseInt(formData.product_id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.store_id) return alert("Please select a branch/location");
    if (!formData.product_id) return alert("Please select a product");
    
    setLoading(true);
    const res = await fetch("/api/stock-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      setFormData({ 
        store_id: "", 
        product_id: "", 
        quantity: 0,
        date: new Date().toISOString().split('T')[0],
        remarks: ""
      });
      onComplete();
      alert("Stock added successfully!");
    }
    setLoading(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto bg-white p-12 rounded-3xl border border-[#141414]/5 shadow-sm"
    >
      <div className="flex justify-between items-center mb-10">
        <h2 className="text-2xl font-serif italic text-[#141414]">Stock In / Purchase Entry</h2>
        <div className="flex items-center gap-2 px-3 py-1 bg-[#F5F5F0] rounded-full">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[9px] font-bold uppercase tracking-widest opacity-50">Active Session</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Select Branch / Location</label>
            <select 
              required
              value={formData.store_id}
              onChange={e => setFormData({...formData, store_id: e.target.value})}
              className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none transition-all"
            >
              <option value="">Choose a location...</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Model No.</label>
              <select 
                required
                value={formData.product_id}
                onChange={e => setFormData({...formData, product_id: e.target.value})}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none transition-all"
              >
                <option value="">Select Model...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.model_no}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Product Category</label>
              <input 
                type="text"
                readOnly
                value={selectedProduct?.category_name || ""}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 opacity-60 outline-none cursor-not-allowed"
                placeholder="Auto-filled"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Leather Category</label>
              <input 
                type="text"
                readOnly
                value={selectedProduct?.leather_category_name || ""}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 opacity-60 outline-none cursor-not-allowed"
                placeholder="Auto-filled"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Leather Colour</label>
              <input 
                type="text"
                readOnly
                value={selectedProduct?.leather_colour_name || ""}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 opacity-60 outline-none cursor-not-allowed"
                placeholder="Auto-filled"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Leather Type</label>
              <input 
                type="text"
                readOnly
                value={selectedProduct?.leather_type_name || ""}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 opacity-60 outline-none cursor-not-allowed"
                placeholder="Auto-filled"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Item Colour</label>
              <input 
                type="text"
                readOnly
                value={selectedProduct?.item_colour_name || ""}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 opacity-60 outline-none cursor-not-allowed"
                placeholder="Auto-filled"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Quantity</label>
              <input 
                required
                type="number" 
                min="1"
                value={formData.quantity}
                onChange={e => setFormData({...formData, quantity: parseInt(e.target.value)})}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Date</label>
              <input 
                required
                type="date" 
                value={formData.date}
                onChange={e => setFormData({...formData, date: e.target.value})}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Product Image</label>
              <div className="p-2 bg-[#F5F5F0] rounded-xl border border-[#141414]/5 min-h-[140px] flex flex-col justify-center">
                {selectedProduct?.image_url ? (
                  <img 
                    src={selectedProduct.image_url} 
                    alt="Product Preview" 
                    onClick={() => setPreviewImage(selectedProduct.image_url || null)}
                    className="w-full h-32 object-contain rounded-lg cursor-zoom-in hover:opacity-80 transition-opacity"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center opacity-20 py-8">
                    <div className="w-8 h-8 rounded-full border-2 border-dashed border-[#141414] mb-2" />
                    <p className="text-[8px] uppercase font-bold">No Image Available</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Remarks</label>
              <textarea 
                value={formData.remarks}
                onChange={e => setFormData({...formData, remarks: e.target.value})}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none h-[140px] transition-all resize-none"
                placeholder="Enter any remarks or references..."
              />
            </div>
          </div>

          <div className="flex justify-center pt-6">
            <button 
              disabled={loading}
              type="submit"
              className="w-full max-w-md bg-[#141414] text-white px-12 py-4 rounded-2xl font-bold uppercase tracking-widest text-sm hover:bg-opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg"
            >
              {loading ? "Processing..." : "Confirm Purchase Entry"}
            </button>
          </div>
        </form>

        {/* Image Preview Modal */}
        <AnimatePresence>
          {previewImage && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
              >
                <button 
                  onClick={() => setPreviewImage(null)}
                  className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors z-10"
                >
                  <X size={24} />
                </button>
                <img src={previewImage} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </motion.div>
            </div>
          )}
        </AnimatePresence>
    </motion.div>
  );
}

function StockOutForm({ type, stores, products, onComplete }: { type: "SALE" | "TRANSFER", stores: Store[], products: Product[], onComplete: () => void }) {
  const [fromStore, setFromStore] = useState("");
  const [toStore, setToStore] = useState("");
  const [clientName, setClientName] = useState("");
  const [salespersonName, setSalespersonName] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [dispatchDate, setDispatchDate] = useState("");
  const [selectedItems, setSelectedItems] = useState<{ product_id: number, quantity: number }[]>([]);
  const [loading, setLoading] = useState(false);

  const addItem = () => {
    if (!fromStore) {
      alert("Please select a location first.");
      return;
    }
    setSelectedItems([...selectedItems, { product_id: 0, quantity: 1 }]);
  };

  const removeItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...selectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSelectedItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) return alert("Add at least one item");
    if (type === "TRANSFER" && !toStore) return alert("Select destination store");

    setLoading(true);
    
    if (isBooking) {
      // Handle as bookings
      try {
        for (const item of selectedItems) {
          await fetch("/api/bookings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              from_store_id: fromStore,
              to_store_id: type === "TRANSFER" ? toStore : null,
              product_id: item.product_id,
              quantity: item.quantity,
              booking_date: bookingDate,
              delivery_date: dispatchDate,
              client_name: clientName,
              salesperson_name: salespersonName,
              status: 'ACCEPTED' // Direct entries are accepted
            })
          });
        }
        alert("Booking(s) confirmed successfully!");
      } catch (err) {
        alert("Failed to process booking");
      }
    } else {
      // Handle as direct sale/transfer
      const res = await fetch("/api/stock-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          from_store_id: fromStore,
          to_store_id: type === "TRANSFER" ? toStore : null,
          items: selectedItems,
          booking_date: null,
          delivery_date: null,
          client_name: type === "SALE" ? clientName : null,
          salesperson_name: type === "SALE" ? salespersonName : null
        })
      });

      if (res.ok) {
        alert(`${type === "SALE" ? "Sale" : "Transfer"} processed successfully!`);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to process stock out");
        setLoading(false);
        return;
      }
    }

    setFromStore("");
    setToStore("");
    setClientName("");
    setSalespersonName("");
    setIsBooking(false);
    setBookingDate(new Date().toISOString().split('T')[0]);
    setDispatchDate("");
    setSelectedItems([]);
    onComplete();
    setLoading(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto bg-white p-12 rounded-3xl border border-[#141414]/5 shadow-sm"
    >
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-2xl font-serif italic">{type === "SALE" ? "Direct Sale" : "Branch Transfer"}</h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">
              {type === "SALE" ? "Location" : "Source Location"}
            </label>
            <select 
              required
              value={fromStore}
              onChange={e => setFromStore(e.target.value)}
              className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none"
            >
              <option value="">Select location...</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {stores.length === 0 && <p className="text-[9px] text-red-500 italic">No locations found.</p>}
          </div>
          
          {type === "SALE" ? (
            <div className="flex items-center gap-3 h-[52px] px-4 bg-[#F5F5F0] rounded-xl border border-[#141414]/10">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50 flex-1">Booking</label>
              <input 
                type="checkbox"
                checked={isBooking}
                onChange={e => setIsBooking(e.target.checked)}
                className="w-5 h-5 accent-[#E61E2A] cursor-pointer"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Destination Location</label>
              <select 
                required
                value={toStore}
                onChange={e => setToStore(e.target.value)}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none"
              >
                <option value="">Select destination location...</option>
                {stores.filter(s => s.id !== fromStore).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Select Items (Multiple Selection)</label>
            <button 
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 hover:opacity-80"
            >
              <Plus size={14} /> Add Item
            </button>
          </div>
          
          <div className="space-y-3">
            {selectedItems.map((item, idx) => {
              const product = products.find(p => p.id === item.product_id);
              return (
                <div key={idx} className="space-y-3 bg-[#F5F5F0]/30 p-6 rounded-2xl border border-[#141414]/5">
                  <div className="flex gap-4 items-end">
                    <div className="flex-1 space-y-1">
                      <label className="text-[9px] uppercase font-bold opacity-40">Choose Product</label>
                      <select 
                        required
                        value={item.product_id}
                        onChange={e => updateItem(idx, "product_id", parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white rounded-lg border-none text-sm"
                      >
                        <option value="0">Choose product...</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.model_no} - {p.leather_colour_name || "No Color"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-32 space-y-1">
                      <label className="text-[9px] uppercase font-bold opacity-40">Qty</label>
                      <input 
                        required
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={e => updateItem(idx, "quantity", parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white rounded-lg border-none text-sm"
                      />
                    </div>
                    <button 
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {product && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-[#141414]/5">
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Item Name</p>
                        <p className="text-[10px] font-medium">{product.model_no}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Category</p>
                        <p className="text-[10px] font-medium">{product.category_name || "N/A"}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Colour Code</p>
                        <p className="text-[10px] font-medium">{product.leather_colour_name || "N/A"}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Leather Type</p>
                        <p className="text-[10px] font-medium">{product.leather_type_name || "N/A"}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {selectedItems.length === 0 && (
              <div className="py-8 text-center border-2 border-dashed border-[#141414]/5 rounded-2xl opacity-30 text-sm">
                No items selected. Click "Add Item" to start.
              </div>
            )}
          </div>
        </div>

        {type === "SALE" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Client Name</label>
                <input 
                  type="text"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none"
                  placeholder="Enter client name..."
                />
                {isBooking && (
                  <div className="pt-2 space-y-1">
                    <label className="text-[9px] uppercase font-bold opacity-40">Booking Date</label>
                    <input 
                      type="date"
                      value={bookingDate}
                      onChange={e => setBookingDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-xs outline-none"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Salesperson Name</label>
                <input 
                  type="text"
                  value={salespersonName}
                  onChange={e => setSalespersonName(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 focus:ring-2 focus:ring-[#141414]/10 outline-none"
                  placeholder="Enter salesperson name..."
                />
                {isBooking && (
                  <div className="pt-2 space-y-1">
                    <label className="text-[9px] uppercase font-bold opacity-40">Dispatch Date</label>
                    <input 
                      type="date"
                      value={dispatchDate}
                      onChange={e => setDispatchDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F5F5F0] rounded-lg border border-[#141414]/10 text-xs outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <button 
          disabled={loading}
          type="submit"
          className="w-full bg-[#141414] text-white py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-opacity-90 transition-all disabled:opacity-50"
        >
          {loading ? "Processing..." : `Confirm ${isBooking ? "Booking" : (type === "SALE" ? "Sale" : "Transfer")}`}
        </button>
      </form>
    </motion.div>
  );
}

function BookingTRFForm({ stores, products, onComplete }: { stores: Store[], products: Product[], onComplete: () => void }) {
  const [type, setType] = useState<"TRF" | "SALE">("TRF");
  const [storeId, setStoreId] = useState("");
  const [selectedItems, setSelectedItems] = useState<{ product_id: number, quantity: number }[]>([]);
  const [clientName, setClientName] = useState("");
  const [salespersonName, setSalespersonName] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);

  useEffect(() => {
    const fetchBookings = async () => {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      setActiveBookings(data.filter((b: any) => b.status === 'ACCEPTED'));
    };
    fetchBookings();
  }, []);

  // Filter products to only those that have active bookings at the selected store
  const bookedProducts = products.filter(p => 
    activeBookings.some(b => b.product_id === p.id && b.from_store_id === storeId)
  );

  const addItem = () => {
    if (!storeId) {
      alert("Please select a location first.");
      return;
    }
    setSelectedItems([...selectedItems, { product_id: 0, quantity: 1 }]);
  };

  const removeItem = (index: number) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...selectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSelectedItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || selectedItems.length === 0) return;
    if (selectedItems.some(item => item.product_id === 0)) {
      alert("Please select a product for all items.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/bookings/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          store_id: storeId,
          items: selectedItems,
          client_name: clientName,
          salesperson_name: salespersonName
        })
      });

      if (res.ok) {
        setSelectedItems([]);
        setClientName("");
        setSalespersonName("");
        onComplete();
        alert(`Booking ${type === "SALE" ? "Sale" : "Transfer"} processed successfully.`);
      } else {
        const data = await res.json();
        alert(`Error: ${data.error}`);
      }
    } catch (e) {
      alert("Failed to process booking action.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto bg-white p-12 rounded-3xl border border-[#141414]/5 shadow-sm"
    >
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-2xl font-serif italic">Booking TRF / Sale</h3>
        <div className="flex items-center gap-6 bg-[#F5F5F0] p-1 rounded-xl border border-[#141414]/5">
          <button 
            onClick={() => setType("TRF")}
            className={cn(
              "px-6 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
              type === "TRF" ? "bg-white shadow-sm text-[#141414]" : "opacity-40"
            )}
          >
            TRF
          </button>
          <button 
            onClick={() => setType("SALE")}
            className={cn(
              "px-6 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
              type === "SALE" ? "bg-white shadow-sm text-[#141414]" : "opacity-40"
            )}
          >
            Sale
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Location Selection</label>
          <select 
            required
            value={storeId}
            onChange={e => setStoreId(e.target.value)}
            className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 outline-none"
          >
            <option value="">Select location...</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Add Items (Booked Only)</label>
            <button 
              type="button"
              onClick={addItem}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 hover:opacity-80"
            >
              <Plus size={14} /> Add Item
            </button>
          </div>
          
          <div className="space-y-3">
            {selectedItems.map((item, idx) => {
              const product = products.find(p => p.id === item.product_id);
              return (
                <div key={idx} className="space-y-3 bg-[#F5F5F0]/30 p-6 rounded-2xl border border-[#141414]/5">
                  <div className="flex gap-4 items-end">
                    <div className="flex-1 space-y-1">
                      <label className="text-[9px] uppercase font-bold opacity-40">Choose Product</label>
                      <select 
                        required
                        value={item.product_id}
                        onChange={e => updateItem(idx, "product_id", parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white rounded-lg border-none text-sm"
                      >
                        <option value="0">Choose product...</option>
                        {bookedProducts.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.model_no} - {p.leather_colour_name || "No Color"}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-32 space-y-1">
                      <label className="text-[9px] uppercase font-bold opacity-40">Qty</label>
                      <input 
                        required
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={e => updateItem(idx, "quantity", parseInt(e.target.value))}
                        className="w-full px-3 py-2 bg-white rounded-lg border-none text-sm"
                      />
                    </div>
                    <button 
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {product && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-[#141414]/5">
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Item Name</p>
                        <p className="text-[10px] font-medium">{product.model_no}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Category</p>
                        <p className="text-[10px] font-medium">{product.category_name || "N/A"}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Colour Code</p>
                        <p className="text-[10px] font-medium">{product.leather_colour_name || "N/A"}</p>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[8px] uppercase font-bold opacity-30">Leather Type</p>
                        <p className="text-[10px] font-medium">{product.leather_type_name || "N/A"}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {selectedItems.length === 0 && (
              <div className="py-8 text-center border-2 border-dashed border-[#141414]/5 rounded-2xl opacity-30 text-sm">
                No items selected. Click "Add Item" to start.
              </div>
            )}
          </div>
        </div>

        {type === "SALE" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Client Name</label>
              <input 
                type="text"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 outline-none"
                placeholder="Enter client name..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Salesperson Name</label>
              <input 
                type="text"
                value={salespersonName}
                onChange={e => setSalespersonName(e.target.value)}
                className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl border border-[#141414]/10 outline-none"
                placeholder="Enter salesperson name..."
              />
            </div>
          </div>
        )}

        <button 
          disabled={loading}
          type="submit"
          className="w-full bg-[#141414] text-white py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-opacity-90 transition-all disabled:opacity-50"
        >
          {loading ? "Processing..." : `Confirm Booking ${type === "SALE" ? "Sale" : "Transfer"}`}
        </button>
      </form>
    </motion.div>
  );
}

function BookingReport({ bookings, onComplete }: { bookings: Booking[], onComplete: () => void }) {
  const handleAction = async (id: number, action: "accept" | "cancel") => {
    const res = await fetch(`/api/bookings/${id}/${action}`, { method: "POST" });
    if (res.ok) {
      onComplete();
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="bg-white rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              <tr className="border-bottom border-[#141414]/5 bg-[#F5F5F0]/50">
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">S.No.</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Image</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Item Name</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Category</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Colour Code</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Leather Type</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Location</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50 text-center">Qty</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Client Name</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Salesperson</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Booking Date</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Dispatch Date</th>
                <th className="px-4 py-4 text-[10px] uppercase tracking-widest font-bold opacity-50">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414]/5">
              {bookings.map((booking, idx) => (
                <tr key={booking.id} className="hover:bg-[#F5F5F0]/30 transition-colors text-xs">
                  <td className="px-4 py-4 opacity-50">{idx + 1}</td>
                  <td className="px-4 py-4">
                    <div className="w-12 h-10 rounded bg-[#F5F5F0] overflow-hidden border border-[#141414]/5">
                      {booking.image_url && <img src={booking.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                    </div>
                  </td>
                  <td className="px-4 py-4 font-bold">{booking.product_name}</td>
                  <td className="px-4 py-4 opacity-60">{booking.category_name || "N/A"}</td>
                  <td className="px-4 py-4 opacity-60">{booking.leather_colour_name || "N/A"}</td>
                  <td className="px-4 py-4 opacity-60">{booking.leather_type_name || "N/A"}</td>
                  <td className="px-4 py-4 font-medium uppercase tracking-wider">{booking.from_store_name}</td>
                  <td className="px-4 py-4 text-center font-bold">{booking.quantity}</td>
                  <td className="px-4 py-4 font-medium">{booking.client_name || "N/A"}</td>
                  <td className="px-4 py-4 font-medium">{booking.salesperson_name || "N/A"}</td>
                  <td className="px-4 py-4 opacity-60">{booking.booking_date}</td>
                  <td className="px-4 py-4 opacity-60">{booking.delivery_date || "N/A"}</td>
                  <td className="px-4 py-4">
                    <button 
                      onClick={() => handleAction(booking.id, "cancel")}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      title="Cancel Booking"
                    >
                      <XCircle size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={13} className="px-6 py-12 text-center opacity-30 text-sm italic">No records found in Booking Report.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
