"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import FlipkartListingsDashboard from "@/components/flipkart-listings-dashboard";
import MultiChannelMarketplaceDashboard from "@/components/multi-channel-marketplace-dashboard";
import BarcodeScanner from "@/components/barcode-scanner";
import Barcode from "react-barcode";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

type Product = {
 id:string; modelId:string; name:string; brand:string; sku:string; barcode:string; listingStatus:string; audience:string; type:string; category:string;
 size:string; color:string; mrp:number; price:number; cost:number; stock:number; reorder:number; imageUrl:string;
 modelNumber:string; description:string; material:string; closureType:string; pattern:string; soleMaterial:string; heelHeight:string;
 occasion:string; idealFor:string; toeShape:string; heelType:string; ankleHeight:string; warranty:string; salesPackage:string; genericName:string;
 hsnCode:string; gstRate:number; taxCode:string; countryOfOrigin:string;
 manufacturerName:string; manufacturerAddress:string; packerName:string; packerAddress:string; importerName:string; importerAddress:string;
 brandApprovalReference:string; packageWeight:string; packageLength:string; packageWidth:string; packageHeight:string;
 fulfilmentProfile:string; dispatchSla:string; shippingProvider:string; procurementType:string; shippingFee:string;
 flipkartFsn:string; flipkartListingId:string; additionalImageUrls:string; marketplaceAttributes:string; brandApprovalRequired:boolean; brandApprovalStatus:string; brandApprovalRequestId:string; brandProofType:string; brandProofReference:string; flipkartLocationId:string; flipkartLocationStatus:string; packageName:string; packageDescription:string; packageFragile:string; shippingFeeLocal:string; shippingFeeZonal:string; shippingFeeNational:string;
};
type Supplier = { id:string; name:string; contact:string; phone:string; email:string; gstin:string; balance:number };
type Customer = { id:string; name:string; phone:string; email:string; notes:string };
type Staff = { id:string; name:string; email:string; role:string; active:boolean };
type Purchase = { id:string; supplier:string; product:string; quantity:number; receivedQuantity:number; unitCost:number; total:number; date:string; status:string };
type Sale = { id:string; product:string; quantity:number; unitPrice:number; subtotal:number; tax:number; total:number; payment:string; billType:string; customer:string; date:string };
type Movement = { id:string; product:string; quantity:number; reason:string; source:string; date:string };
type Store = { products:Product[]; suppliers:Supplier[]; customers:Customer[]; staff:Staff[]; purchases:Purchase[]; sales:Sale[]; movements:Movement[] };
type Tab = "Dashboard"|"Products"|"Suppliers"|"Purchases"|"Inventory"|"Sales & POS"|"Customers"|"Staff"|"Reports"|"Marketplace";
type Values = Record<string,string>;
const EMPTY:Store={products:[],suppliers:[],customers:[],staff:[],purchases:[],sales:[],movements:[]};
const tabs: {name:Tab;icon:string;group:string}[]=[
{name:"Dashboard",icon:"▦",group:"OVERVIEW"},{name:"Products",icon:"◇",group:"CATALOGUE"},{name:"Inventory",icon:"▤",group:"CATALOGUE"},
{name:"Suppliers",icon:"♧",group:"PROCUREMENT"},{name:"Purchases",icon:"⇩",group:"PROCUREMENT"},
{name:"Sales & POS",icon:"▣",group:"SELLING"},{name:"Customers",icon:"♙",group:"SELLING"},{name:"Staff",icon:"♚",group:"ADMINISTRATION"},{name:"Reports",icon:"▥",group:"ADMINISTRATION"},{name:"Marketplace",icon:"⇄",group:"CHANNELS"}];
const id=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
const today=()=>new Date().toISOString().slice(0,10);
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n||0);
const number=(v:string)=>Number(v)||0;
function Field({label,name,value,onChange,type="text",required=false,placeholder=""}:{label:string;name:string;value:string;onChange:(name:string,value:string)=>void;type?:string;required?:boolean;placeholder?:string}){
 return <label className="field"><span>{label}</span><input name={name} type={type} value={value} required={required} placeholder={placeholder} onChange={e=>onChange(name,e.target.value)}/></label>;
}
function Choice({label,name,value,options,onChange}:{label:string;name:string;value:string;options:string[];onChange:(name:string,value:string)=>void}){
 return <label className="field"><span>{label}</span><select name={name} value={value} onChange={e=>onChange(name,e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select></label>;
}
function PanelTitle({title,description,action}:{title:string;description?:string;action?:React.ReactNode}){return <div className="panel-title"><div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>;}
function ProductChoice({label,name,value,products,onChange}:{label:string;name:string;value:string;products:Product[];onChange:(name:string,value:string)=>void}){return <label className="field"><span>{label}</span><select name={name} value={value} onChange={e=>onChange(name,e.target.value)}><option value="">Select a product SKU</option>{products.map(p=><option key={p.id} value={p.id}>{p.sku} · {p.name} · Size {p.size} · Stock {p.stock}</option>)}</select></label>;}
function Empty({title,detail}:{title:string;detail:string}){return <div className="empty"><div className="empty-mark">◇</div><strong>{title}</strong><p>{detail}</p></div>;}
function DataTable({headers,children}:{headers:string[];children:React.ReactNode}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;}

export default function OperationsPage(){
 const supabase=useMemo(()=>getSupabaseBrowserClient(),[]);
 const [session,setSession]=useState<Session|null>(null);
 const [authReady,setAuthReady]=useState(false);
 const [authEmail,setAuthEmail]=useState("");
 const [authPassword,setAuthPassword]=useState("");
 const [authError,setAuthError]=useState("");
 const [orgId,setOrgId]=useState<string|null>(null);
 const [workspaceLoading,setWorkspaceLoading]=useState(false);
 const [store,setStore]=useState<Store>(EMPTY);
 const [hydrated,setHydrated]=useState(false);
 const [tab,setTab]=useState<Tab>("Dashboard");
 const [values,setValues]=useState<Values>({});
 const [query,setQuery]=useState("");
 const [notice,setNotice]=useState("");
 const [showForm,setShowForm]=useState(false);
 const [showScanner,setShowScanner]=useState(false);
 const [listingBusySku,setListingBusySku]=useState("");
 useEffect(()=>{
  if(!supabase){try{const saved=localStorage.getItem("vijayasri-operations-demo-v1");if(saved){const parsed=JSON.parse(saved) as Store;setStore({...EMPTY,...parsed});}}catch{setNotice("Saved local demo data could not be read. Starting with an empty workspace.");}setHydrated(true);return;}
  let mounted=true;
  supabase.auth.getSession().then(({data,error})=>{if(!mounted)return;if(error)setAuthError(error.message);setSession(data.session);setAuthReady(true);setHydrated(true);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{setSession(nextSession);setAuthReady(true);setHydrated(true);});
  return ()=>{mounted=false;subscription.unsubscribe();};
 },[supabase]);
 useEffect(()=>{if(!supabase&&hydrated){localStorage.setItem("vijayasri-operations-demo-v1",JSON.stringify(store));}},[store,hydrated,supabase]);
 const sessionUserId=session?.user?.id;
 useEffect(()=>{
  if(!supabase||!sessionUserId)return;
  let mounted=true;
  (async()=>{
   setWorkspaceLoading(true);
   const {data:membership,error:membershipError}=await supabase.from("org_memberships").select("org_id").eq("user_id",sessionUserId).eq("status","active").limit(1).maybeSingle();
   if(!mounted)return;
   if(membershipError||!membership?.org_id){setAuthError(membershipError?.message||"No active Operations organisation is linked to this login.");setWorkspaceLoading(false);return;}
   const activeOrgId=membership.org_id as string;setOrgId(activeOrgId);
   const {data:rows,error}=await supabase.from("products").select("id,product_code,name,model_number,audience,footwear_type,description,attributes,hsn_code,default_gst_rate,brand_id,category_id,brands!products_brand_id_fkey(name),categories!products_category_id_fkey(name),product_variants!product_variants_product_id_fkey(id,sku,cost_price,mrp,selling_price,reorder_level,gst_rate,size_id,color_id,sizes!product_variants_size_id_fkey(size_label),colors!product_variants_color_id_fkey(name),inventory_balances!inventory_balances_variant_id_fkey(*))").eq("org_id",activeOrgId);
   if(!mounted)return;
   if(error){setAuthError("Could not load products: "+error.message);setWorkspaceLoading(false);return;}
   const {data:details, error:detailsError}=await supabase.from("marketplace_product_details").select("*").eq("org_id",activeOrgId);
   const {data:variantDetails,error:variantDetailsError}=await supabase.from("marketplace_variant_details").select("*").eq("org_id",activeOrgId);
   const {data:barcodeRows,error:barcodeError}=await supabase.from("variant_barcodes").select("variant_id,barcode").eq("org_id",activeOrgId);
   if(!mounted)return;
   if(detailsError||variantDetailsError||barcodeError){setAuthError("Could not load Flipkart product details. Confirm the Flipkart seller-fields migration is applied.");setWorkspaceLoading(false);return;}
   const detailMap=new Map((details||[]).map(x=>[x.product_id+":"+x.marketplace,x]));
   const variantMap=new Map((variantDetails||[]).map(x=>[x.variant_id+":"+x.marketplace,x]));
   const barcodeMap=new Map((barcodeRows||[]).map(x=>[x.variant_id,x.barcode]));
   const loaded:Product[]=[];
   for(const p of rows||[]){
    const fk=detailMap.get(p.id+":flipkart")||{};
    for(const v of p.product_variants||[]){
     const fkv=variantMap.get(v.id+":flipkart")||{};
     const b=(v.inventory_balances||[]).reduce((acc,x)=>({on_hand_qty:acc.on_hand_qty+Number(x.on_hand_qty??x.on_hand??0),reserved_qty:acc.reserved_qty+Number(x.reserved_qty??x.reserved??0),damaged_qty:acc.damaged_qty+Number(x.damaged_qty??x.damaged??0)}),{on_hand_qty:0,reserved_qty:0,damaged_qty:0});
     const imgs=Array.isArray(fk.image_urls)?fk.image_urls:[];
     const footwearAttrs=(p.attributes?.footwear_attributes||{}) as Record<string,string>;
     loaded.push({
      id:v.id,modelId:p.id,name:p.name,brand:p.brands?.[0]?.name||"",sku:v.sku,barcode:barcodeMap.get(v.id)||v.sku,listingStatus:fkv.listing_status||"unmapped",audience:p.audience||"unisex",type:p.footwear_type||"Other",category:p.categories?.[0]?.name||"",
      size:v.sizes?.[0]?.size_label||"",color:v.colors?.[0]?.name||"",mrp:Number(v.mrp)||0,price:Number(v.selling_price)||0,cost:Number(v.cost_price)||0,
      stock:Math.max(0,Number(b.on_hand_qty||0)-Number(b.reserved_qty||0)-Number(b.damaged_qty||0)),reorder:Number(v.reorder_level)||0,imageUrl:imgs[0]||"",
      modelNumber:p.model_number||"",description:p.description||"",material:footwearAttrs.material||"",closureType:footwearAttrs.closure_type||"",pattern:footwearAttrs.pattern||"",soleMaterial:footwearAttrs.sole_material||"",heelHeight:footwearAttrs.heel_height||"",occasion:footwearAttrs.occasion||"",idealFor:footwearAttrs.ideal_for||"",toeShape:footwearAttrs.toe_shape||"",heelType:footwearAttrs.heel_type||"",ankleHeight:footwearAttrs.ankle_height||"",warranty:footwearAttrs.warranty||"",salesPackage:footwearAttrs.sales_package||"",genericName:fk.generic_name||"",
      hsnCode:p.hsn_code||"",gstRate:Number(v.gst_rate??p.default_gst_rate)||0,taxCode:fk.tax_code||"",countryOfOrigin:fk.country_of_origin||"IN",
      manufacturerName:fk.manufacturer_name||"",manufacturerAddress:fk.manufacturer_address||"",packerName:fk.packer_name||"",packerAddress:fk.packer_address||"",importerName:fk.importer_name||"",importerAddress:fk.importer_address||"",
      brandApprovalReference:fk.brand_authorization_reference||"",packageWeight:String(fk.package_weight_kg||""),packageLength:String(fk.package_length_cm||""),packageWidth:String(fk.package_width_cm||""),packageHeight:String(fk.package_height_cm||""),
      fulfilmentProfile:fk.fulfillment_profile||"",dispatchSla:String(fk.dispatch_sla_days||""),shippingProvider:fk.shipping_provider||"",procurementType:fk.procurement_type||"",shippingFee:String(fk.shipping_fee||""),flipkartFsn:fkv.external_product_id||fk.external_product_id||"",flipkartListingId:fkv.flipkart_listing_id||"",brandApprovalRequired:Boolean(fk.brand_approval_required),brandApprovalStatus:fk.brand_approval_status||"not_required",brandApprovalRequestId:fk.brand_approval_request_id||"",brandProofType:fk.brand_proof_type||"purchase_invoice",brandProofReference:fk.brand_proof_reference||"",flipkartLocationId:fk.flipkart_location_id||"",flipkartLocationStatus:fk.flipkart_location_status||"ENABLED",packageName:fk.flipkart_package_name||"DEFAULT",packageDescription:fk.flipkart_package_description||"",packageFragile:String(fk.flipkart_package_fragile??""),shippingFeeLocal:String(fk.flipkart_shipping_fee_local||""),shippingFeeZonal:String(fk.flipkart_shipping_fee_zonal||""),shippingFeeNational:String(fk.flipkart_shipping_fee_national||""),additionalImageUrls:imgs.slice(1).join("\n"),marketplaceAttributes:JSON.stringify(fk.category_attributes||{})
     });
    }
   }
   setStore(current=>({...current,products:loaded}));setWorkspaceLoading(false);
  })().catch(error=>{if(mounted){setAuthError(error instanceof Error?error.message:"Unexpected database error.");setWorkspaceLoading(false);}});
  return ()=>{mounted=false;};
 },[supabase,sessionUserId]);
 const update=(name:string,value:string)=>setValues(v=>({...v,[name]:value}));
 const reset=()=>{setValues({});setShowForm(false);};
 const addMovement=(product:Product,quantity:number,reason:string,source:string)=>({id:id(),product:product.name,quantity,reason,source,date:new Date().toISOString()});
 const filteredProducts=useMemo(()=>store.products.filter(p=>[p.name,p.brand,p.sku,p.barcode,p.size,p.color].join(" ").toLowerCase().includes(query.toLowerCase())),[store.products,query]);
 const defaultTaxCode=store.products.find(p=>(p.listingStatus||"").toLowerCase()==="active"&&p.taxCode)?.taxCode||store.products.find(p=>p.taxCode)?.taxCode||"";
 const handleBarcodeScan=(value:string)=>{const match=store.products.find(p=>p.barcode===value||p.sku===value);setShowScanner(false);if(match){setQuery(match.barcode||match.sku);setNotice("Barcode matched: "+match.name+" · "+match.sku);}else{setQuery(value);setNotice("No product matched barcode "+value+". Search result filtered by scanned value.");}};
 const salesToday=store.sales.filter(s=>s.date===today());
 const salesValue=salesToday.reduce((a,s)=>a+s.total,0);
 const grossProfit=store.sales.reduce((a,s)=>{const p=store.products.find(x=>x.id===s.product);return a+s.quantity*(s.unitPrice-(p?.cost??0));},0);
 const stockUnits=store.products.reduce((a,p)=>a+p.stock,0);
 const lowStock=store.products.filter(p=>p.stock<=p.reorder);
 const allSales=store.sales.reduce((a,s)=>a+s.total,0);
 const setPage=(t:Tab)=>{setTab(t);setQuery("");setNotice("");reset();};
 const notify=(s:string)=>{setNotice(s);setShowForm(false);setValues({});};
 const startForm=(defaults:Values={})=>{setValues(defaults);setShowForm(true);setNotice("");};
 const saveFlipkartMapping=async(product:Product,fsn:string,listingId:string)=>{
  if(!fsn.trim()&&!listingId.trim()){setNotice("Enter a Flipkart FSN or listing ID before saving the mapping.");return;}
  if(supabase&&orgId){
   const {error}=await supabase.from("marketplace_variant_details").upsert({org_id:orgId,product_id:product.modelId,variant_id:product.id,marketplace:"flipkart",seller_sku:product.sku,external_product_id:fsn.trim()||null,flipkart_listing_id:listingId.trim()||null,updated_at:new Date().toISOString()},{onConflict:"org_id,marketplace,variant_id"});
   if(error){setNotice("Could not save Flipkart SKU mapping: "+error.message);return;}
  }
  setStore(current=>({...current,products:current.products.map(p=>p.id===product.id?{...p,flipkartFsn:fsn.trim(),flipkartListingId:listingId.trim()}:p)}));
  setNotice("Flipkart FSN/listing mapping saved for "+product.sku+".");
 };
 const listOnFlipkart=async(product:Product)=>{
  if(!supabase||!orgId){setNotice("Sign in to the shared Operations workspace before creating a Flipkart listing.");return;}
  if(listingBusySku)return;
  const missing:string[]=[];
  if(!/^[A-Za-z0-9]{13,16}$/.test(product.flipkartFsn||""))missing.push("valid Flipkart FSN");
  if(!product.hsnCode)missing.push("HSN code");
  if(!product.taxCode)missing.push("exact Flipkart tax code");
  if(!product.manufacturerName||!product.manufacturerAddress)missing.push("manufacturer name and address");
  if(!product.packerName||!product.packerAddress)missing.push("packer name and address");
  if(!product.packageWeight||!product.packageLength||!product.packageWidth||!product.packageHeight)missing.push("package weight and dimensions");
  if(!product.fulfilmentProfile||!product.dispatchSla||!product.shippingProvider||!product.procurementType)missing.push("fulfilment and shipping settings");
  if(!product.flipkartLocationId)missing.push("seller location ID");
  if(product.brandApprovalRequired&&product.brandApprovalStatus!=="approved")missing.push("confirmed brand LOA approval");
  if(missing.length){setNotice("Cannot list "+product.sku+". Complete: "+missing.join(", ")+".");return;}
  if(!Number.isInteger(product.mrp)||!Number.isInteger(product.price)||product.mrp<0||product.price<0){setNotice("MRP and selling price must be valid non-negative whole rupee values.");return;}
  setListingBusySku(product.sku);setNotice("");
  const {error:mappingError}=await supabase.from("marketplace_variant_details").upsert({org_id:orgId,product_id:product.modelId,variant_id:product.id,marketplace:"flipkart",seller_sku:product.sku,external_product_id:product.flipkartFsn,updated_at:new Date().toISOString()},{onConflict:"org_id,marketplace,variant_id"});
  if(mappingError){setListingBusySku("");setNotice("Could not save the Flipkart SKU mapping: "+mappingError.message);return;}
  const payload={
   product_id:product.flipkartFsn,
   price:{mrp:product.mrp,selling_price:product.price,currency:"INR"},
   tax:{hsn:product.hsnCode,tax_code:product.taxCode},
   listing_status:"INACTIVE",
   fulfillment_profile:product.fulfilmentProfile,
   fulfillment:{dispatch_sla:Number(product.dispatchSla),shipping_provider:product.shippingProvider,procurement_type:product.procurementType},
   packages:[{name:product.packageName||"DEFAULT",description:product.packageDescription||"",fragile:product.packageFragile==="true",dimensions:{length:Number(product.packageLength),breadth:Number(product.packageWidth),height:Number(product.packageHeight)},weight:Number(product.packageWeight)}],
   locations:[{id:product.flipkartLocationId,status:product.flipkartLocationStatus==="DISABLED"?"DISABLED":"ENABLED",inventory:0}],
   address_label:{
    manufacturer_details:[product.manufacturerName+" - "+product.manufacturerAddress],
    packer_details:[product.packerName+" - "+product.packerAddress],
    countries_of_origin:[product.countryOfOrigin||"IN"],
    ...(product.importerName&&product.importerAddress?{importer_details:[product.importerName+" - "+product.importerAddress]}:{})
   }
  };
  try{
   const {data,error}=await supabase.functions.invoke("flipkart-marketplace",{body:{action:"create_listing",orgId,listings:{[product.sku]:payload}}});
   if(error)throw new Error(error.message||"Flipkart request failed.");
   if(data?.error)throw new Error(data.error);
   if(!data?.ok||!["success","partial"].includes(data.status))throw new Error("Flipkart did not confirm the listing request.");
   const skuResult=data.result?.[product.sku];
   if(skuResult&&String(skuResult.status||"").toLowerCase()==="failure")throw new Error("Flipkart rejected this SKU: "+JSON.stringify(skuResult));
   setStore(current=>({...current,products:current.products.map(p=>p.id===product.id?{...p,listingStatus:"inactive"}:p)}));
   setNotice("Flipkart accepted the create-listing request for "+product.sku+". It was submitted as INACTIVE with zero inventory. Refresh the dashboard to verify the per-SKU result.");
  }catch(error){setNotice("Flipkart listing failed for "+product.sku+": "+(error instanceof Error?error.message:"Unknown error."));}
  finally{setListingBusySku("");}
 };
 const saveBrandApproval=async(product:Product,status:string,requestId=product.brandApprovalRequestId)=>{
  if(!["pending","approved","rejected"].includes(status))return;
  if(supabase&&orgId){
   const {error}=await supabase.from("marketplace_product_details").update({brand_approval_status:status,brand_approval_request_id:requestId||null,readiness_status:status==="approved"?"ready_for_catalog":"incomplete",updated_at:new Date().toISOString()}).eq("org_id",orgId).eq("product_id",product.modelId).eq("marketplace","flipkart");
   if(error){setNotice("Could not update brand approval: "+error.message);return;}
  }
  setStore(current=>({...current,products:current.products.map(p=>p.modelId===product.modelId?{...p,brandApprovalStatus:status,brandApprovalRequestId:requestId}:p)}));
  setNotice("Flipkart brand approval details updated for "+product.brand+" / "+product.name+".");
 };
 const saveProduct=async (e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  const modelId=id();
  const lines=(values.variantRows||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const variants=lines.length?lines.map(line=>{
    const [sku,size,color,cost,mrp,price,stock,reorder,flipkartFsn,flipkartListingId]=line.split("|").map(x=>x.trim());
    return {sku,size,color,cost,mrp,price,stock,reorder,flipkartFsn,flipkartListingId};
  }):[{sku:values.sku,size:values.size,color:values.color,cost:values.cost,mrp:values.mrp,price:values.price,stock:values.stock,reorder:values.reorder,flipkartFsn:values.flipkartFsn,flipkartListingId:values.flipkartListingId}];
  if(!values.name?.trim()||!values.brand?.trim()||!values.category?.trim()){setNotice("Product name, brand and category are required.");return;}
  if(variants.some(v=>!v.sku||!v.size||!v.color||!v.mrp||!v.price)){setNotice("Each variant row needs SKU, size, colour, MRP and selling price.");return;}
  const skus=variants.map(v=>v.sku.toLowerCase());
  if(new Set(skus).size!==skus.length||store.products.some(x=>skus.includes(x.sku.toLowerCase()))){setNotice("A variant SKU is duplicated. Every size/colour combination must have a unique SKU.");return;}
  if(values.marketplaceAttributes?.trim()){try{const parsed=JSON.parse(values.marketplaceAttributes);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error();}catch{setNotice("Flipkart category attributes must be valid JSON.");return;}}
  const shared={
    modelId,name:values.name.trim(),brand:values.brand.trim(),audience:values.audience||"Unisex",type:values.type||"Other",
    category:values.category.trim(),modelNumber:values.modelNumber||"",description:values.description||"",material:values.material||"",
    closureType:values.closureType||"",pattern:values.pattern||"",soleMaterial:values.soleMaterial||"",heelHeight:values.heelHeight||"",
    occasion:values.occasion||"",idealFor:values.idealFor||"",toeShape:values.toeShape||"",heelType:values.heelType||"",ankleHeight:values.ankleHeight||"",
    warranty:values.warranty||"",salesPackage:values.salesPackage||"",genericName:values.genericName||"",
    hsnCode:values.hsnCode||"",gstRate:number(values.gstRate),taxCode:values.taxCode||defaultTaxCode||"",countryOfOrigin:values.countryOfOrigin||"IN",
    manufacturerName:values.manufacturerName||"",manufacturerAddress:values.manufacturerAddress||"",packerName:values.packerName||"",
    packerAddress:values.packerAddress||"",importerName:values.importerName||"",importerAddress:values.importerAddress||"",
    brandApprovalReference:values.brandProofReference||"",packageWeight:values.packageWeight||"",packageLength:values.packageLength||"",
    packageWidth:values.packageWidth||"",packageHeight:values.packageHeight||"",fulfilmentProfile:values.fulfilmentProfile||"",
    dispatchSla:values.dispatchSla||"",shippingProvider:values.shippingProvider||"",procurementType:values.procurementType||"",shippingFee:values.shippingFee||"",
    imageUrl:values.imageUrl||"",additionalImageUrls:values.additionalImageUrls||"",marketplaceAttributes:values.marketplaceAttributes||"",brandApprovalRequired:["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase()),brandApprovalStatus:["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?(["approved","rejected"].includes(values.brandApprovalStatus||"")?values.brandApprovalStatus:"pending"):"not_required",brandApprovalRequestId:values.brandApprovalRequestId||"",brandProofType:["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?"brand_authorization_letter":(values.brandProofType||"purchase_invoice"),brandProofReference:values.brandProofReference||"",flipkartLocationId:values.flipkartLocationId||"",flipkartLocationStatus:values.flipkartLocationStatus||"ENABLED",packageName:values.packageName||"DEFAULT",packageDescription:values.packageDescription||"",packageFragile:values.packageFragile||"",shippingFeeLocal:values.shippingFeeLocal||"",shippingFeeZonal:values.shippingFeeZonal||"",shippingFeeNational:values.shippingFeeNational||""
  };
  const created:Product[]=variants.map(v=>({...shared,id:id(),sku:v.sku,barcode:"VJS"+id().replace(/-/g,"").slice(0,12).toUpperCase(),listingStatus:"unmapped",size:v.size,color:v.color,flipkartFsn:v.flipkartFsn||values.flipkartFsn||"",flipkartListingId:v.flipkartListingId||values.flipkartListingId||"",mrp:number(v.mrp),price:number(v.price),cost:number(v.cost),stock:number(v.stock),reorder:number(v.reorder)}));
  if(created.some(p=>p.stock<0||p.cost<0||p.mrp<0||p.price<0||p.reorder<0)){setNotice("Variant quantities and prices cannot be negative.");return;}
  if(supabase&&orgId){
   const imageUrls=[values.imageUrl,...(values.additionalImageUrls||"").split(/\r?\n/)].map(x=>x.trim()).filter(Boolean);
   const parseJson=(raw:string)=>raw.trim()?JSON.parse(raw):{};
   const flipkartDetails={country_of_origin:values.countryOfOrigin||"IN",manufacturer_name:values.manufacturerName||"",manufacturer_address:values.manufacturerAddress||"",packer_name:values.packerName||"",packer_address:values.packerAddress||"",importer_name:values.importerName||"",importer_address:values.importerAddress||"",brand_authorization_reference:values.brandProofReference||"",brand_approval_required:shared.brandApprovalRequired,brand_approval_status:shared.brandApprovalStatus,brand_approval_request_id:values.brandApprovalRequestId||"",brand_proof_type:shared.brandProofType,brand_proof_reference:values.brandProofReference||"",package_weight_kg:values.packageWeight||null,package_length_cm:values.packageLength||null,package_width_cm:values.packageWidth||null,package_height_cm:values.packageHeight||null,package_name:values.packageName||"DEFAULT",package_description:values.packageDescription||"",package_fragile:values.packageFragile||null,location_id:values.flipkartLocationId||"",location_status:values.flipkartLocationStatus||"ENABLED",fulfillment_profile:values.fulfilmentProfile||"",dispatch_sla_days:values.dispatchSla||null,shipping_provider:values.shippingProvider||"",procurement_type:values.procurementType||"",shipping_fee:values.shippingFee||null,shipping_fee_local:values.shippingFeeLocal||null,shipping_fee_zonal:values.shippingFeeZonal||null,shipping_fee_national:values.shippingFeeNational||null,tax_code:values.taxCode||defaultTaxCode||"",generic_name:values.genericName||"",category_attributes:parseJson(values.marketplaceAttributes||""),image_urls:imageUrls,variants:variants.map(v=>({seller_sku:v.sku,flipkart_product_id:v.flipkartFsn||values.flipkartFsn||"",flipkart_listing_id:v.flipkartListingId||values.flipkartListingId||"",color_name:v.color,size_label:v.size,selling_price:number(v.price),mrp:number(v.mrp)}))};
   const {data:productId,error}=await supabase.rpc("create_product_with_flipkart_details",{p_org_id:orgId,p_product:{product_code:values.modelNumber?.trim()||variants[0].sku,model_number:values.modelNumber||null,name:values.name.trim(),brand:values.brand.trim(),category:values.category.trim(),audience:(values.audience||"Unisex").toLowerCase(),footwear_type:values.type||"Other",description:values.description||"",hsn_code:values.hsnCode||"",default_gst_rate:number(values.gstRate),image_urls:imageUrls,footwear_attributes:{material:values.material||"",closure_type:values.closureType||"",pattern:values.pattern||"",sole_material:values.soleMaterial||"",heel_height:values.heelHeight||"",occasion:values.occasion||"",ideal_for:values.idealFor||"",toe_shape:values.toeShape||"",heel_type:values.heelType||"",ankle_height:values.ankleHeight||"",warranty:values.warranty||"",sales_package:values.salesPackage||""}},p_variants:variants.map(v=>({sku:v.sku,size_label:v.size,color_name:v.color,cost_price:number(v.cost),mrp:number(v.mrp),selling_price:number(v.price),gst_rate:number(values.gstRate),reorder_level:number(v.reorder),opening_qty:number(v.stock),flipkart_product_id:v.flipkartFsn||values.flipkartFsn||"",flipkart_listing_id:v.flipkartListingId||values.flipkartListingId||""})),p_flipkart_details:flipkartDetails});
   if(error||!productId){setNotice("Product was not saved to Supabase: "+(error?.message||"No product ID returned."));return;}
   const {data:dbVariants,error:variantError}=await supabase.from("product_variants").select("id,sku").eq("org_id",orgId).eq("product_id",productId);
   const {data:dbBarcodes}=await supabase.from("variant_barcodes").select("variant_id,barcode").eq("org_id",orgId);
   if(variantError){setNotice("Product was created, but its variants could not be reloaded: "+variantError.message);return;}
   const idBySku=new Map((dbVariants||[]).map(v=>[v.sku,v.id]));
   const barcodeByVariant=new Map((dbBarcodes||[]).map(b=>[b.variant_id,b.barcode]));
   const persisted=created.map(p=>({...p,id:idBySku.get(p.sku)||p.id,barcode:barcodeByVariant.get(idBySku.get(p.sku)||"")||p.barcode,modelId:productId}));
   setStore(current=>({...current,products:[...persisted,...current.products]}));
   notify(persisted.length===1?"Product and SKU saved to Operations Supabase.":"Product model and "+persisted.length+" size/colour SKUs saved to Operations Supabase.");
   return;
  }
  setStore(s=>({...s,products:[...created,...s.products],movements:[...created.filter(p=>p.stock>0).map(p=>addMovement(p,p.stock,"Opening stock","Product setup")),...s.movements]}));
  notify(created.length===1?"Product and SKU created in local demo.":"Product model and "+created.length+" size/colour SKUs created in local demo.");
};
 const saveSupplier=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setStore(s=>({...s,suppliers:[{id:id(),name:values.name.trim(),contact:values.contact||"",phone:values.phone||"",email:values.email||"",gstin:values.gstin||"",balance:number(values.balance)},...s.suppliers]}));notify("Supplier added.");};
 const saveCustomer=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setStore(s=>({...s,customers:[{id:id(),name:values.name.trim(),phone:values.phone||"",email:values.email||"",notes:values.notes||""},...s.customers]}));notify("Customer added.");};
 const saveStaff=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setStore(s=>({...s,staff:[{id:id(),name:values.name.trim(),email:values.email,role:values.role||"Cashier",active:true},...s.staff]}));notify("Staff member added. Access is recorded locally only until authentication is configured.");};
 const persistStockMovement=async(product:Product,delta:number,movementType:string,reason:string)=>{
  if(!supabase||!orgId)return;
  const {error}=await supabase.rpc("ops_record_stock_movement",{p_org_id:orgId,p_variant_id:product.id,p_quantity_delta:delta,p_movement_type:movementType,p_reason:reason,p_idempotency_key:"ops-ui-"+crypto.randomUUID()});
  if(error)throw new Error(error.message);
 };
 const syncFlipkartStock=async(product:Product)=>{
  if(!supabase||!orgId)return "not connected";
  const [mappingResult,detailsResult,stockResult]=await Promise.all([
   supabase.from("marketplace_variant_details").select("external_product_id,listing_status").eq("org_id",orgId).eq("marketplace","flipkart").eq("variant_id",product.id).maybeSingle(),
   supabase.from("marketplace_product_details").select("flipkart_location_id,brand_approval_required,brand_approval_status").eq("org_id",orgId).eq("marketplace","flipkart").eq("product_id",product.modelId).maybeSingle(),
   supabase.from("inventory_balances").select("*").eq("variant_id",product.id).maybeSingle()
  ]);
  if(mappingResult.error)throw new Error(mappingResult.error.message);
  if(detailsResult.error)throw new Error(detailsResult.error.message);
  if(stockResult.error)throw new Error(stockResult.error.message);
  const mapping=mappingResult.data,details=detailsResult.data,balance=stockResult.data;
  if(!mapping||!details||!["active","inactive"].includes(String(mapping.listing_status||"").toLowerCase()))return "not mapped";
  if(!/^[A-Za-z0-9]{13,16}$/.test(mapping.external_product_id||"")||!details.flipkart_location_id)return "mapping incomplete";
  if(details.brand_approval_required&&details.brand_approval_status!=="approved")return "brand approval pending";
  const onHand=Number(balance?.on_hand_qty??balance?.on_hand??0);
  const reserved=Number(balance?.reserved_qty??balance?.reserved??0);
  const damaged=Number(balance?.damaged_qty??balance?.damaged??0);
  const available=Math.max(0,Math.floor(Number(balance?.available??balance?.available_qty??(onHand-reserved-damaged))));
  const {data,error}=await supabase.functions.invoke("flipkart-marketplace",{body:{action:"update_inventory",orgId,listings:{[product.sku]:{product_id:mapping.external_product_id,locations:[{id:details.flipkart_location_id,inventory:available}]}}}});
  if(error)throw new Error(error.message);
  if(!data?.ok)throw new Error(data?.error||"Flipkart inventory update failed.");
  const remote=data.result?.[product.sku];
  if(String(remote?.status||"").toLowerCase()!=="success")throw new Error(remote?JSON.stringify(remote):"Flipkart did not return a per-SKU inventory status.");
  return "synced";
 };
 const savePurchase=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product first.");return;}const qty=number(values.quantity),cost=number(values.unitCost);if(qty<=0||cost<0){setNotice("Enter a valid quantity and unit cost.");return;}const status=values.status||"Received";const receivedQty=status==="Received"?qty:status==="Partially received"?number(values.receivedQuantity):0;if(receivedQty<0||receivedQty>qty||(status==="Partially received"&&receivedQty===0)){setNotice("Enter a received quantity greater than zero and no more than the ordered quantity.");return;}const purchase:Purchase={id:id(),supplier:values.supplier||"Unassigned",product:p.name,quantity:qty,receivedQuantity:receivedQty,unitCost:cost,total:qty*cost,date:values.date||today(),status};try{if(receivedQty)await persistStockMovement(p,receivedQty,"purchase_receipt","Purchase receipt "+purchase.id);setStore(s=>({...s,purchases:[purchase,...s.purchases],products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock+receivedQty,cost:receivedQty?cost:x.cost}:x),movements:receivedQty?[addMovement(p,receivedQty,"Purchase receipt",purchase.id),...s.movements]:s.movements}));let sync="not mapped";if(receivedQty)try{sync=await syncFlipkartStock(p);}catch(err){sync="failed: "+(err instanceof Error?err.message:String(err));}notify(receivedQty?"Purchase recorded; "+receivedQty+" units received. "+(sync==="synced"?"Flipkart stock synchronised.":sync.startsWith("failed")?"Operations stock saved, but Flipkart sync "+sync+".":"No eligible Flipkart listing; Operations stock saved."):"Purchase order recorded. Stock has not been increased.");}catch(err){setNotice("Purchase was not saved: "+(err instanceof Error?err.message:String(err)));}};
 const saveAdjustment=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product.");return;}const qty=number(values.quantity);if(!qty||p.stock+qty<0){setNotice("Adjustment must be non-zero and cannot make stock negative.");return;}try{await persistStockMovement(p,qty,"adjustment",values.reason||"Stock count correction");setStore(s=>({...s,products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock+qty}:x),movements:[addMovement(p,qty,values.reason||"Manual adjustment","Adjustment"),...s.movements]}));let sync="not mapped";try{sync=await syncFlipkartStock(p);}catch(err){sync="failed: "+(err instanceof Error?err.message:String(err));}notify("Inventory adjustment saved. "+(sync==="synced"?"Flipkart stock synchronised.":sync.startsWith("failed")?"Operations stock saved, but Flipkart sync "+sync+".":"No eligible Flipkart listing; Operations stock saved."));}catch(err){setNotice("Inventory adjustment was not saved: "+(err instanceof Error?err.message:String(err)));}};
 const saveSale=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product.");return;}const qty=number(values.quantity),price=number(values.unitPrice||String(p.price)),taxRate=values.billType==="GST"?number(values.taxRate):0;if(qty<=0||qty>p.stock){setNotice("Insufficient stock. Available quantity: "+p.stock+".");return;}const subtotal=qty*price,tax=subtotal*taxRate/100;const sale:Sale={id:id(),product:p.name,quantity:qty,unitPrice:price,subtotal,tax,total:subtotal+tax,payment:values.payment||"Cash",billType:values.billType||"Non-GST",customer:values.customer||"Walk-in",date:today()};try{await persistStockMovement(p,-qty,"sale","POS sale completed "+sale.id);setStore(s=>({...s,sales:[sale,...s.sales],products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock-qty}:x),movements:[addMovement(p,-qty,"POS sale",sale.id),...s.movements]}));let sync="not mapped";try{sync=await syncFlipkartStock(p);}catch(err){sync="failed: "+(err instanceof Error?err.message:String(err));}notify("Sale saved. Total "+money(sale.total)+". Stock reduced by "+qty+". "+(sync==="synced"?"Flipkart stock synchronised.":sync.startsWith("failed")?"Operations stock saved, but Flipkart sync "+sync+".":"No eligible Flipkart listing; Operations stock saved."));}catch(err){setNotice("Sale was not saved: "+(err instanceof Error?err.message:String(err)));}};
 const exportCsv=(filename:string,rows:string[][])=>{const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);};
 const renderForm=()=>{
 if(!showForm)return null;
 let body:React.ReactNode=null;
 if(tab==="Products")body=<>
  <div className="form-section-title">01 · Product identity</div>
  <Field label="Product / model name" name="name" value={values.name||""} onChange={update} required/>
  <Field label="Model / style number" name="modelNumber" value={values.modelNumber||""} onChange={update}/>
  <Field label="Brand" name="brand" value={values.brand||""} onChange={update} required/>
  <Field label="Category / marketplace vertical" name="category" value={values.category||"Sandal"} onChange={update} required placeholder="e.g. Sandal, Shoe, Slipper"/>
  <Choice label="Audience" name="audience" value={values.audience||"Unisex"} options={["Men","Women","Kids","Unisex"]} onChange={update}/>
  <Choice label="Footwear type" name="type" value={values.type||"Other"} options={["Casual","Formal","Sports","Heels","Wedges","Sandals","Slippers","School","Boots","Flats","Other"]} onChange={update}/>
  <Field label="Description / key features" name="description" value={values.description||""} onChange={update}/>
  <Field label="Material" name="material" value={values.material||""} onChange={update}/>
  <Field label="Closure type" name="closureType" value={values.closureType||""} onChange={update}/>
  <Field label="Pattern" name="pattern" value={values.pattern||""} onChange={update}/>
  <Field label="Sole material" name="soleMaterial" value={values.soleMaterial||""} onChange={update}/>
  <Field label="Heel height (where applicable)" name="heelHeight" value={values.heelHeight||""} onChange={update}/>
  <Field label="Occasion" name="occasion" value={values.occasion||""} onChange={update}/>
  <Field label="Ideal for / intended use" name="idealFor" value={values.idealFor||""} onChange={update}/>
  <Field label="Toe shape" name="toeShape" value={values.toeShape||""} onChange={update}/>
  <Field label="Heel type" name="heelType" value={values.heelType||""} onChange={update}/>
  <Field label="Ankle height" name="ankleHeight" value={values.ankleHeight||""} onChange={update}/>
  <Field label="Warranty (if applicable)" name="warranty" value={values.warranty||""} onChange={update}/>
  <Field label="Sales package contents" name="salesPackage" value={values.salesPackage||""} onChange={update}/>
  <Field label="Generic product name" name="genericName" value={values.genericName||""} onChange={update}/>
  <div className="form-section-title">02 · Size and colour variants</div>
  <div className="form-help">Enter one sellable SKU per line, using: SKU | Size | Colour | Cost | MRP | Selling price | Opening stock | Reorder level | Flipkart FSN (optional) | Flipkart listing ID (optional). Each line creates a stock-tracked variant under this product model.</div>
  <label className="field field-wide"><span>Variant rows (one per size / colour)</span><textarea name="variantRows" rows={5} value={values.variantRows||""} placeholder={"VJS-HEEL-07-BLK | 7 | Black | 180 | 420 | 420 | 5 | 2 | FSN_OPTIONAL | LISTING_ID_OPTIONAL\nVJS-HEEL-08-BLK | 8 | Black | 180 | 420 | 420 | 4 | 2 | FSN_OPTIONAL | LISTING_ID_OPTIONAL"} onChange={e=>update("variantRows",e.target.value)}/></label>
  <Field label="SKU (single-variant shortcut)" name="sku" value={values.sku||""} onChange={update} placeholder="Used if variant rows are empty"/>
  <Field label="Size (single-variant shortcut)" name="size" value={values.size||""} onChange={update}/>
  <Field label="Colour (single-variant shortcut)" name="color" value={values.color||""} onChange={update}/>
  <div className="form-section-title">03 · Tax and compliance</div>
  <Field label="HSN code" name="hsnCode" value={values.hsnCode||""} onChange={update}/>
  <Field label="GST rate (%)" name="gstRate" type="number" value={values.gstRate||""} onChange={update}/>
  <Field label="Flipkart tax code (default from active listing)" name="taxCode" value={values.taxCode??defaultTaxCode} onChange={update}/>
  <p className="form-help">{defaultTaxCode?"Defaulting to "+defaultTaxCode+" from the active/most recently saved Flipkart tax code. Change only when this product needs a different code.":"No active Flipkart listing tax code is linked yet. Enter the Seller Hub tax code for the first listing; new products can reuse it."}</p>
  <Field label="Country of origin (ISO-2 code)" name="countryOfOrigin" value={values.countryOfOrigin||"IN"} onChange={update}/>
  <Field label="Manufacturer name" name="manufacturerName" value={values.manufacturerName||""} onChange={update}/>
  <Field label="Manufacturer full address" name="manufacturerAddress" value={values.manufacturerAddress||""} onChange={update}/>
  <Field label="Packer name" name="packerName" value={values.packerName||""} onChange={update}/>
  <Field label="Packer full address" name="packerAddress" value={values.packerAddress||""} onChange={update}/>
  <Field label="Importer name (if applicable)" name="importerName" value={values.importerName||""} onChange={update}/>
  <Field label="Importer full address (if applicable)" name="importerAddress" value={values.importerAddress||""} onChange={update}/>
  <Choice label="Brand proof type" name="brandProofType" value={values.brandProofType||(["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?"brand_authorization_letter":"purchase_invoice")} options={["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?["brand_authorization_letter"]:["purchase_invoice","brand_authorization_letter"]} onChange={update}/>
  <Choice label="Brand approval status" name="brandApprovalStatus" value={values.brandApprovalStatus||(["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?"pending":"not_required")} options={["walkaroo","bata"].includes((values.brand||"").trim().toLowerCase())?["pending","approved","rejected"]:["not_required"]} onChange={update}/>
  <Field label="Brand approval request ID (if submitted)" name="brandApprovalRequestId" value={values.brandApprovalRequestId||""} onChange={update}/>
  <Field label="Brand proof / LOA / purchase invoice reference" name="brandProofReference" value={values.brandProofReference||""} onChange={update}/>
  <div className="form-help">Walkaroo and Bata listings remain blocked until brand approval is marked approved. Other brands use a valid purchase invoice as supporting proof.</div>
  <div className="form-section-title">04 · Packaging and fulfilment</div>
  <Field label="Package weight (kg)" name="packageWeight" type="number" value={values.packageWeight||""} onChange={update}/>
  <Field label="Package length (cm)" name="packageLength" type="number" value={values.packageLength||""} onChange={update}/>
  <Field label="Package width (cm)" name="packageWidth" type="number" value={values.packageWidth||""} onChange={update}/>
  <Field label="Package height (cm)" name="packageHeight" type="number" value={values.packageHeight||""} onChange={update}/>
  <div className="form-section-title">05 · Flipkart listing setup</div>
  <Field label="Default Flipkart FSN (optional; can be entered per SKU row)" name="flipkartFsn" value={values.flipkartFsn||""} onChange={update}/>
  <Field label="Default Flipkart seller listing ID (optional)" name="flipkartListingId" value={values.flipkartListingId||""} onChange={update}/>
  <Field label="Flipkart seller location ID (from Onboarding API)" name="flipkartLocationId" value={values.flipkartLocationId||""} onChange={update}/>
  <Choice label="Location status" name="flipkartLocationStatus" value={values.flipkartLocationStatus||"ENABLED"} options={["ENABLED","DISABLED"]} onChange={update}/>
  <Choice label="Fulfilment profile" name="fulfilmentProfile" value={values.fulfilmentProfile||"NON_FBF"} options={["NON_FBF","FBF_LITE","FBF","FBF_AND_FBF_LITE","FBF_AND_NON_FBF"]} onChange={update}/>
  <Field label="Dispatch SLA (days)" name="dispatchSla" type="number" value={values.dispatchSla||""} onChange={update}/>
  <Choice label="Shipping provider" name="shippingProvider" value={values.shippingProvider||"SELLER"} options={["FLIPKART","SELLER","FLIPKART_SELLER"]} onChange={update}/>
  <Choice label="Procurement type" name="procurementType" value={values.procurementType||"REGULAR"} options={["REGULAR","EXPRESS","INTERNATIONAL","MADE_TO_ORDER","DOMESTIC"]} onChange={update}/>
  <Field label="Local shipping fee (₹, if applicable)" name="shippingFeeLocal" type="number" value={values.shippingFeeLocal||""} onChange={update}/>
  <Field label="Zonal shipping fee (₹, if applicable)" name="shippingFeeZonal" type="number" value={values.shippingFeeZonal||""} onChange={update}/>
  <Field label="National shipping fee (₹, if applicable)" name="shippingFeeNational" type="number" value={values.shippingFeeNational||""} onChange={update}/>
  <Field label="Package name / identifier" name="packageName" value={values.packageName||"DEFAULT"} onChange={update}/>
  <Field label="Package description" name="packageDescription" value={values.packageDescription||""} onChange={update}/>
  <Choice label="Fragile package" name="packageFragile" value={values.packageFragile||"false"} options={["false","true"]} onChange={update}/>
  <div className="form-section-title">06 · Images and category attributes</div>
  <Field label="Primary product image URL" name="imageUrl" value={values.imageUrl||""} onChange={update}/>
  <label className="field field-wide"><span>Additional image URLs (one HTTPS URL per line)</span><textarea name="additionalImageUrls" rows={3} value={values.additionalImageUrls||""} onChange={e=>update("additionalImageUrls",e.target.value)}/></label>
  <label className="field field-wide"><span>Flipkart category attributes (JSON copied from the Seller Hub category template)</span><textarea name="marketplaceAttributes" rows={4} value={values.marketplaceAttributes||""} placeholder={'{"sizeChart":"India","upperMaterial":"Synthetic","occasion":"Casual"}'} onChange={e=>update("marketplaceAttributes",e.target.value)}/></label>
  </>;
 if(tab==="Suppliers")body=<><Field label="Supplier / company name" name="name" value={values.name||""} onChange={update} required/><Field label="Contact person" name="contact" value={values.contact||""} onChange={update}/><Field label="Phone" name="phone" value={values.phone||""} onChange={update}/><Field label="Email" name="email" value={values.email||""} onChange={update}/><Field label="GSTIN" name="gstin" value={values.gstin||""} onChange={update}/><Field label="Opening balance (₹)" name="balance" type="number" value={values.balance||"0"} onChange={update}/></>;
 if(tab==="Customers")body=<><Field label="Customer name" name="name" value={values.name||""} onChange={update} required/><Field label="Phone" name="phone" value={values.phone||""} onChange={update}/><Field label="Email" name="email" value={values.email||""} onChange={update}/><Field label="Notes" name="notes" value={values.notes||""} onChange={update}/></>;
 if(tab==="Staff")body=<><Field label="Staff name" name="name" value={values.name||""} onChange={update} required/><Field label="Email" name="email" value={values.email||""} onChange={update} required/><Choice label="Role" name="role" value={values.role||"Cashier"} options={["Owner","Admin","Manager","Cashier","Inventory","Purchase"]} onChange={update}/></>;
 if(tab==="Purchases")body=<><Choice label="Supplier" name="supplier" value={values.supplier||""} options={["",...store.suppliers.map(s=>s.name)]} onChange={update}/><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/>{values.product&&<p className="hint">{store.products.find(p=>p.id===values.product)?.sku}</p>}<Field label="Quantity" name="quantity" type="number" value={values.quantity||"1"} onChange={update} required/><Field label="Unit cost (₹)" name="unitCost" type="number" value={values.unitCost||""} onChange={update} required/><Field label="Purchase date" name="date" type="date" value={values.date||today()} onChange={update}/><Choice label="Receipt status" name="status" value={values.status||"Received"} options={["Received","Ordered","Partially received"]} onChange={update}/>{values.status==="Partially received"&&<Field label="Quantity received now" name="receivedQuantity" type="number" value={values.receivedQuantity||""} onChange={update} required/>}</>;
 if(tab==="Inventory")body=<><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/><Field label="Adjustment (+/- units)" name="quantity" type="number" value={values.quantity||""} onChange={update} required/><Choice label="Reason" name="reason" value={values.reason||"Stock count correction"} options={["Stock count correction","Damaged stock","Found stock","Write-off","Transfer in","Transfer out"]} onChange={update}/></>;
 if(tab==="Sales & POS")body=<><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/>{values.product&&<p className="hint">Available: {store.products.find(p=>p.id===values.product)?.stock} · List price: {money(store.products.find(p=>p.id===values.product)?.price||0)}</p>}<Field label="Quantity" name="quantity" type="number" value={values.quantity||"1"} onChange={update} required/><Field label="Unit selling price (₹)" name="unitPrice" type="number" value={values.unitPrice||String(store.products.find(p=>p.id===values.product)?.price||"")} onChange={update}/><Choice label="Bill type" name="billType" value={values.billType||"Non-GST"} options={["Non-GST","GST"]} onChange={update}/>{values.billType==="GST"&&<Field label="Tax rate (%) — confirm applicable rate" name="taxRate" type="number" value={values.taxRate||"0"} onChange={update}/>}<Choice label="Payment method" name="payment" value={values.payment||"Cash"} options={["Cash","UPI","Card","Bank transfer","Credit"]} onChange={update}/><Choice label="Customer" name="customer" value={values.customer||"Walk-in"} options={["Walk-in",...store.customers.map(c=>c.name)]} onChange={update}/></>;
 return <form className="form-card" onSubmit={tab==="Products"?saveProduct:tab==="Suppliers"?saveSupplier:tab==="Customers"?saveCustomer:tab==="Staff"?saveStaff:tab==="Purchases"?savePurchase:tab==="Inventory"?saveAdjustment:saveSale}><div className="form-grid">{body}</div><div className="form-actions"><button type="button" className="button secondary" onClick={reset}>Cancel</button><button type="submit" className="button primary">{tab==="Sales & POS"?"Complete sale":tab==="Inventory"?"Save adjustment":"Save record"}</button></div></form>;
 };
 const searchBox=<div className="search-row"><input className="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by product, SKU or barcode…"/><button className="button secondary" onClick={()=>setShowScanner(true)}>▣ Scan barcode</button></div>;
 const headerAction=(label:string,fn:()=>void)=><button className="button primary" onClick={fn}>＋ {label}</button>;
 const renderContent=()=>{
 if(tab==="Dashboard")return <><div className="metric-grid"><Metric label="Today's sales" value={money(salesValue)} note={`${salesToday.length} transactions today`} icon="↗"/><Metric label="Gross profit (recorded)" value={money(grossProfit)} note="Sales less current product cost basis" icon="◈"/><Metric label="Units in stock" value={String(stockUnits)} note={`${store.products.length} product SKUs`} icon="▤"/><Metric label="Low-stock SKUs" value={String(lowStock.length)} note="At or below reorder threshold" icon="!" /></div><div className="two-col"><section className="panel"><PanelTitle title="Recent sales" description="Latest completed POS transactions" action={<button className="text-button" onClick={()=>setPage("Sales & POS")}>Open POS →</button>}/>{store.sales.length?<DataTable headers={["Receipt","Product","Qty","Total"]}>{store.sales.slice(0,6).map(s=><tr key={s.id}><td>{s.id.slice(0,8).toUpperCase()}</td><td>{s.product}</td><td>{s.quantity}</td><td>{money(s.total)}</td></tr>)}</DataTable>:<Empty title="No sales recorded yet" detail="Complete a POS sale to see it here."/>}</section><section className="panel"><PanelTitle title="Stock alerts" description="Products requiring attention"/>{lowStock.length?<DataTable headers={["SKU / Product","On hand"]}>{lowStock.slice(0,6).map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.sku}</small></td><td><span className="pill warning">{p.stock} left</span></td></tr>)}</DataTable>:<Empty title="No low-stock alerts" detail="Add products and set reorder levels to monitor stock."/>}</section></div><section className="panel"><PanelTitle title="Getting started" description="A suggested setup sequence"/><div className="steps"><span>01 · Add product SKUs</span><span>02 · Add suppliers</span><span>03 · Record purchases</span><span>04 · Start billing at POS</span></div></section></>;
 if(tab==="Products")return <section className="panel"><PanelTitle title="Product catalogue" description="Product models with stock-tracked size/colour SKUs and marketplace data." action={headerAction("Add product model",()=>startForm())}/>{searchBox}{showScanner&&<BarcodeScanner onDetected={handleBarcodeScan} onClose={()=>setShowScanner(false)} />}{showForm&&renderForm()}{store.products.length?<DataTable headers={["SKU","Product / model","Brand","Category","Size / colour","Barcode / product ID","MRP","Selling","Stock","Flipkart FSN","Brand approval","Flipkart data"]}>{filteredProducts.map(p=><tr key={p.id}><td className="mono">{p.sku}</td><td><strong>{p.name}</strong><small>{p.modelNumber||p.type}</small></td><td>{p.brand}</td><td>{p.category||"—"}</td><td>{p.size} / {p.color}</td><td>{p.barcode?<div className="barcode-label"><Barcode value={p.barcode} format="CODE128" width={1.1} height={34} fontSize={10} margin={2}/><small>{p.barcode}</small></div>:p.sku}</td><td>{money(p.mrp)}</td><td>{money(p.price)}</td><td><span className={p.stock<=p.reorder?"pill warning":"pill"}>{p.stock}</span></td><td><div className="flipkart-mapping-cell"><input aria-label={"Flipkart FSN for "+p.sku} value={p.flipkartFsn} placeholder="FSN" onChange={e=>setStore(current=>({...current,products:current.products.map(x=>x.id===p.id?{...x,flipkartFsn:e.target.value}:x)}))}/><input aria-label={"Flipkart listing ID for "+p.sku} value={p.flipkartListingId} placeholder="Listing ID" onChange={e=>setStore(current=>({...current,products:current.products.map(x=>x.id===p.id?{...x,flipkartListingId:e.target.value}:x)}))}/><button type="button" className="button secondary" onClick={()=>saveFlipkartMapping(p,p.flipkartFsn,p.flipkartListingId)}>Save mapping</button></div></td><td>{p.brandApprovalRequired?<div className="brand-approval-cell"><select aria-label={"Brand approval status for "+p.sku} value={p.brandApprovalStatus} onChange={e=>setStore(current=>({...current,products:current.products.map(x=>x.modelId===p.modelId?{...x,brandApprovalStatus:e.target.value}:x)}))}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><input aria-label={"Seller Hub approval request ID for "+p.sku} value={p.brandApprovalRequestId} placeholder="Request ID" onChange={e=>setStore(current=>({...current,products:current.products.map(x=>x.modelId===p.modelId?{...x,brandApprovalRequestId:e.target.value}:x)}))}/><button type="button" className="button secondary" onClick={()=>saveBrandApproval(p,p.brandApprovalStatus,p.brandApprovalRequestId)}>Save approval</button></div>:<span className="pill">Invoice proof</span>}</td><td><span className={p.hsnCode&&p.taxCode&&p.countryOfOrigin&&p.manufacturerName&&p.manufacturerAddress&&p.packerName&&p.packerAddress&&p.packageWeight&&p.packageLength&&p.packageWidth&&p.packageHeight?"pill success":"pill warning"}>{p.hsnCode&&p.taxCode&&p.countryOfOrigin&&p.manufacturerName&&p.manufacturerAddress&&p.packerName&&p.packerAddress&&p.packageWeight&&p.packageLength&&p.packageWidth&&p.packageHeight?"Common details complete":"Details pending"}</span><div style={{marginTop:7}}><button type="button" className="button secondary" disabled={listingBusySku===p.sku} onClick={()=>{if(["active","inactive"].includes((p.listingStatus||"").toLowerCase()))setPage("Marketplace");else void listOnFlipkart(p);}}>{listingBusySku===p.sku?"Submitting…":["active","inactive"].includes((p.listingStatus||"").toLowerCase())?"View listing status":"List on Flipkart"}</button></div></td></tr>)}</DataTable>:<Empty title="No products yet" detail="Add a product model and one or more size/colour SKU variants to start managing stock."/>}</section>;
 if(tab==="Marketplace")return supabase&&orgId?<MultiChannelMarketplaceDashboard supabase={supabase} orgId={orgId} products={store.products} onList={product=>{const fullProduct=store.products.find(item=>item.id===product.id);return fullProduct?listOnFlipkart(fullProduct):Promise.resolve();}}/>:<section className="panel"><h2>Marketplace dashboard requires the shared Operations login</h2><p>Sign in to the authenticated Operations workspace to view channel readiness and Flipkart listing status.</p></section>;
 if(tab==="Suppliers")return <section className="panel"><PanelTitle title="Suppliers" description="Supplier contacts, GSTIN and opening balances" action={headerAction("Add supplier",()=>startForm())}/>{showForm&&renderForm()}{store.suppliers.length?<DataTable headers={["Supplier","Contact","Phone","GSTIN","Balance"]}>{store.suppliers.map(s=><tr key={s.id}><td><strong>{s.name}</strong><small>{s.email}</small></td><td>{s.contact||"—"}</td><td>{s.phone||"—"}</td><td className="mono">{s.gstin||"—"}</td><td>{money(s.balance)}</td></tr>)}</DataTable>:<Empty title="No suppliers added" detail="Create supplier records before recording purchase bills."/>}</section>;
 if(tab==="Purchases")return <section className="panel"><PanelTitle title="Purchases" description="Purchase orders, bills and goods receipt" action={headerAction("Record purchase",()=>startForm({status:"Received",date:today(),quantity:"1"}))}/>{showForm&&renderForm()}{store.purchases.length?<DataTable headers={["Reference","Date","Supplier","Product","Ordered","Received","Unit cost","Total","Status"]}>{store.purchases.map(p=><tr key={p.id}><td className="mono">{p.id.slice(0,8).toUpperCase()}</td><td>{p.date}</td><td>{p.supplier}</td><td>{p.product}</td><td>{p.quantity}</td><td>{p.receivedQuantity}</td><td>{money(p.unitCost)}</td><td>{money(p.total)}</td><td><span className="pill">{p.status}</span></td></tr>)}</DataTable>:<Empty title="No purchases recorded" detail="Record a purchase. Stock is added only when the receipt status is Received."/>}</section>;
 if(tab==="Inventory")return <><section className="panel"><PanelTitle title="Inventory" description="Live local stock by SKU, plus an auditable movement history" action={headerAction("Adjust stock",()=>startForm())}/>{showForm&&renderForm()}{store.products.length?<DataTable headers={["SKU","Product","Size","Colour","On hand","Reorder at","Status"]}>{store.products.map(p=><tr key={p.id}><td className="mono">{p.sku}</td><td>{p.name}</td><td>{p.size}</td><td>{p.color}</td><td><strong>{p.stock}</strong></td><td>{p.reorder}</td><td><span className={p.stock<=p.reorder?"pill warning":"pill success"}>{p.stock<=p.reorder?"Reorder":"Healthy"}</span></td></tr>)}</DataTable>:<Empty title="Inventory is empty" detail="Add products with opening stock or record a purchase receipt."/>}</section><section className="panel"><PanelTitle title="Stock movement ledger" description="Receipts, sales and manual adjustments"/>{store.movements.length?<DataTable headers={["Date","Product","Movement","Reason","Source"]}>{store.movements.map(m=><tr key={m.id}><td>{new Date(m.date).toLocaleString("en-IN")}</td><td>{m.product}</td><td className={m.quantity<0?"negative":"positive"}>{m.quantity>0?"+":""}{m.quantity}</td><td>{m.reason}</td><td>{m.source}</td></tr>)}</DataTable>:<Empty title="No stock movements" detail="Every recorded stock change will be listed here."/>}</section></>;
 if(tab==="Sales & POS")return <><section className="panel"><PanelTitle title="Point of sale" description="Walk-in billing with stock validation and payment tracking" action={headerAction("New sale",()=>startForm({billType:"Non-GST",payment:"Cash",quantity:"1"}))}/>{showForm&&renderForm()}{store.sales.length?<DataTable headers={["Receipt","Date","Product","Qty","Customer","Bill","Payment","Total"]}>{store.sales.map(s=><tr key={s.id}><td className="mono">{s.id.slice(0,8).toUpperCase()}</td><td>{s.date}</td><td>{s.product}</td><td>{s.quantity}</td><td>{s.customer}</td><td>{s.billType}</td><td>{s.payment}</td><td><strong>{money(s.total)}</strong></td></tr>)}</DataTable>:<Empty title="No sales yet" detail="Add products and stock, then create your first POS transaction."/>}</section><div className="notice"><span>i</span><p>Tax rate is entered by the operator for each GST bill. Confirm the applicable HSN and GST rate with your accountant. This prototype does not yet generate compliant tax invoices, PDFs, refunds or payment gateway transactions.</p></div></>;
 if(tab==="Customers")return <section className="panel"><PanelTitle title="Customers" description="Customer directory and contact information" action={headerAction("Add customer",()=>startForm())}/>{showForm&&renderForm()}{store.customers.length?<DataTable headers={["Customer","Phone","Email","Notes"]}>{store.customers.map(c=><tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.phone||"—"}</td><td>{c.email||"—"}</td><td>{c.notes||"—"}</td></tr>)}</DataTable>:<Empty title="No customers added" detail="Add customer profiles for repeat sales and customer selection at POS."/>}</section>;
 if(tab==="Staff")return <section className="panel"><PanelTitle title="Staff directory" description="Role assignments for planning access control" action={headerAction("Add staff",()=>startForm())}/>{showForm&&renderForm()}{store.staff.length?<DataTable headers={["Staff member","Email","Assigned role","Status"]}>{store.staff.map(s=><tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.email}</td><td><span className="pill">{s.role}</span></td><td>{s.active?"Active":"Inactive"}</td></tr>)}</DataTable>:<Empty title="No staff records" detail="Add staff members and assign intended roles. Login and permissions require Supabase Auth."/>}<div className="notice"><span>i</span><p>Role labels are informational in this local prototype. They do not restrict access. Enforced staff permissions will be implemented with authenticated server-side checks and database row-level security.</p></div></section>;
 return <><section className="metric-grid"><Metric label="Total sales" value={money(allSales)} note={`${store.sales.length} receipts`} icon="↗"/><Metric label="Recorded gross margin" value={money(grossProfit)} note="Calculated using current product cost" icon="◈"/><Metric label="Purchase value" value={money(store.purchases.reduce((a,p)=>a+p.total,0))} note="Recorded purchase entries" icon="⇩"/><Metric label="Inventory units" value={String(stockUnits)} note="Current SKU quantities" icon="▤"/></section><section className="panel"><PanelTitle title="Reports" description="Export the current local demo records as CSV"/><div className="report-actions"><button className="button secondary" onClick={()=>exportCsv("vijayasri-products.csv",[["SKU","Product","Brand","Audience","Size","Colour","MRP","Price","Cost","Stock"],...store.products.map(p=>[p.sku,p.name,p.brand,p.audience,p.size,p.color,String(p.mrp),String(p.price),String(p.cost),String(p.stock)])])}>Export products</button><button className="button secondary" onClick={()=>exportCsv("vijayasri-sales.csv",[["Receipt","Date","Product","Qty","Unit price","Subtotal","Tax","Total","Payment","Bill type","Customer"],...store.sales.map(s=>[s.id,s.date,s.product,String(s.quantity),String(s.unitPrice),String(s.subtotal),String(s.tax),String(s.total),s.payment,s.billType,s.customer])])}>Export sales</button><button className="button secondary" onClick={()=>exportCsv("vijayasri-purchases.csv",[["Reference","Date","Supplier","Product","Qty","Unit cost","Total","Status"],...store.purchases.map(p=>[p.id,p.date,p.supplier,p.product,String(p.quantity),String(p.unitCost),String(p.total),p.status])])}>Export purchases</button><button className="button secondary" onClick={()=>exportCsv("vijayasri-stock-ledger.csv",[["Date","Product","Quantity","Reason","Source"],...store.movements.map(m=>[m.date,m.product,String(m.quantity),m.reason,m.source])])}>Export stock ledger</button></div><div className="report-note">Profit is an indicative prototype calculation using the current product cost field. For accurate realised profit, the production database will preserve cost snapshots on each sale and purchase.</div></section></>;
 };
 if(supabase&&!authReady)return <main className="app-shell"><section className="main-panel"><div className="page-content"><section className="panel"><h1>Connecting to Vijayasri Operations…</h1></section></div></section></main>;
 if(supabase&&!session)return <main className="app-shell"><section className="main-panel"><div className="page-content"><section className="panel"><p className="eyebrow">VIJAYASRI FOOTWEAR OPERATIONS</p><h1>Sign in</h1><p className="subheading">Use your authorised Operations account to access the shared product catalogue.</p>{authError&&<div className="notice"><span>!</span><p>{authError}</p></div>}<form className="form-card" onSubmit={async e=>{e.preventDefault();setAuthError("");const {error}=await supabase.auth.signInWithPassword({email:authEmail,password:authPassword});if(error)setAuthError(error.message);}}><div className="form-grid"><label className="field"><span>Email</span><input type="email" autoComplete="username" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} required/></label><label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} required/></label></div><div className="form-actions"><button className="button primary" type="submit">Sign in securely</button></div></form></section></div></section></main>;
 if(supabase&&session&&workspaceLoading)return <main className="app-shell"><section className="main-panel"><div className="page-content"><section className="panel"><h1>Loading your Operations workspace…</h1>{authError&&<p>{authError}</p>}</section></div></section></main>;
 if(supabase&&session&&!orgId)return <main className="app-shell"><section className="main-panel"><div className="page-content"><section className="panel"><h1>Workspace access unavailable</h1><p>{authError||"No active organisation membership was found."}</p><button className="button secondary" onClick={()=>supabase.auth.signOut()}>Sign out</button></section></div></section></main>;
 return <main className="app-shell"><aside className="sidebar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setPage("Dashboard");}}><span className="brand-mark">V</span><span><strong>Vijayasri</strong><small>FOOTWEAR OPERATIONS</small></span></a><div className="workspace-label">WORKSPACE</div><nav className="nav-list" aria-label="Main navigation">{tabs.map(t=><button key={t.name} className={tab===t.name?"nav-item active":"nav-item"} onClick={()=>setPage(t.name)}><span className="nav-icon">{t.icon}</span><span>{t.name}</span></button>)}</nav><div className="sidebar-bottom"><div className="store-avatar">VF</div><div><strong>Vijayasri Footwear</strong><small>{supabase?"Shared Supabase workspace":"Local demo workspace"}</small></div></div></aside><section className="main-panel"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {tab}</div><div className="topbar-right"><span className="environment"><i/> {supabase?"Supabase · "+(hydrated?"Connected":"Loading"):"Local demo · "+(hydrated?"Saved":"Loading")}</span>{supabase&&<button className="button secondary" onClick={()=>supabase.auth.signOut()}>Sign out</button>}<button className="user-avatar" title="Vijayasri workspace">VF</button></div></header><div className="page-content"><div className="page-heading"><div><p className="eyebrow">{tab==="Dashboard"?"OVERVIEW":"OPERATIONS"}</p><h1>{tab==="Dashboard"?"Store overview":tab}</h1><p className="subheading">{tab==="Dashboard"?"A consolidated view of your store activity.":`Manage ${tab.toLowerCase()} in one workspace.`}</p></div>{tab!=="Dashboard"&&<span className="date-label">Vijayasri Footwear</span>}</div>{notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice("")}>×</button></div>}{renderContent()}<footer>Vijayasri Footwear Operations <span>•</span> {supabase?"Products and marketplace metadata are stored in the Operations database. Other modules remain local until connected.":"Local demo data is stored in this browser only."}</footer></div></section></main>;
}
function Metric({label,value,note,icon}:{label:string;value:string;note:string;icon:string}){return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><strong className="metric-value">{value}</strong><p>{note}</p></article>;}
