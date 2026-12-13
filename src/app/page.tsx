"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import MarketplacePanel from "@/components/marketplace-panel";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

type Product = {
 id:string; modelId:string; name:string; brand:string; sku:string; audience:string; type:string; category:string;
 size:string; color:string; mrp:number; price:number; cost:number; stock:number; reorder:number; imageUrl:string;
 modelNumber:string; description:string; material:string; closureType:string; pattern:string; soleMaterial:string; heelHeight:string;
 occasion:string; idealFor:string; toeShape:string; heelType:string; ankleHeight:string; warranty:string; salesPackage:string; genericName:string;
 hsnCode:string; gstRate:number; taxCode:string; countryOfOrigin:string;
 manufacturerName:string; manufacturerAddress:string; packerName:string; packerAddress:string; importerName:string; importerAddress:string;
 brandApprovalReference:string; packageWeight:string; packageLength:string; packageWidth:string; packageHeight:string;
 fulfilmentProfile:string; dispatchSla:string; shippingProvider:string; procurementType:string; shippingFee:string;
 flipkartFsn:string; flipkartListingId:string; amazonAsin:string; amazonProductType:string; amazonItemTypeKeyword:string; amazonBrowseNode:string; amazonExternalProductId:string; amazonExternalProductIdType:string; amazonManufacturerPartNumber:string; amazonModelName:string; amazonTargetGender:string; amazonAgeRange:string; amazonSizeSystem:string; amazonSizeClass:string; amazonVariationTheme:string; amazonParentSku:string; amazonFulfilmentChannel:string; amazonConditionType:string; amazonBulletPoints:string; amazonSearchTerms:string; additionalImageUrls:string; marketplaceAttributes:string; amazonAttributes:string;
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
 useEffect(()=>{
  if(!supabase){try{const saved=localStorage.getItem("vijayasri-operations-demo-v1");if(saved){const parsed=JSON.parse(saved) as Store;setStore({...EMPTY,...parsed});}}catch{setNotice("Saved local demo data could not be read. Starting with an empty workspace.");}setHydrated(true);return;}
  let mounted=true;
  supabase.auth.getSession().then(({data,error})=>{if(!mounted)return;if(error)setAuthError(error.message);setSession(data.session);setAuthReady(true);setHydrated(true);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>{setSession(nextSession);setAuthReady(true);setHydrated(true);});
  return ()=>{mounted=false;subscription.unsubscribe();};
 },[supabase]);
 useEffect(()=>{if(!supabase&&hydrated){localStorage.setItem("vijayasri-operations-demo-v1",JSON.stringify(store));}},[store,hydrated,supabase]);
 useEffect(()=>{
  if(!supabase||!session?.user)return;
  let mounted=true;
  (async()=>{
   setWorkspaceLoading(true);
   const {data:membership,error:membershipError}=await supabase.from("org_memberships").select("org_id").eq("user_id",session.user.id).eq("status","active").limit(1).maybeSingle();
   if(!mounted)return;
   if(membershipError||!membership?.org_id){setAuthError(membershipError?.message||"No active Operations organisation is linked to this login.");setWorkspaceLoading(false);return;}
   const activeOrgId=membership.org_id as string;setOrgId(activeOrgId);
   const {data:rows,error}=await supabase.from("products").select("id,product_code,name,model_number,audience,footwear_type,description,hsn_code,default_gst_rate,brand_id,category_id,brands(name),categories(name),product_variants(id,sku,cost_price,mrp,selling_price,reorder_level,gst_rate,size_id,color_id,sizes(size_label),colors(name),inventory_balances(on_hand_qty,reserved_qty,damaged_qty))").eq("org_id",activeOrgId);
   if(!mounted)return;
   if(error){setAuthError("Could not load products: "+error.message);setWorkspaceLoading(false);return;}
   const {data:details, error:detailsError}=await supabase.from("marketplace_product_details").select("*").eq("org_id",activeOrgId);
   const {data:variantDetails,error:variantDetailsError}=await supabase.from("marketplace_variant_details").select("*").eq("org_id",activeOrgId);
   if(!mounted)return;
   if(detailsError||variantDetailsError){setAuthError("Could not load marketplace product details. Apply the dual-marketplace migration first.");setWorkspaceLoading(false);return;}
   const detailMap=new Map((details||[]).map(x=>[x.product_id+":"+x.marketplace,x]));
   const variantMap=new Map((variantDetails||[]).map(x=>[x.variant_id+":"+x.marketplace,x]));
   const loaded:Product[]=[];
   for(const p of rows||[]){
    const fk=detailMap.get(p.id+":flipkart")||{};const am=detailMap.get(p.id+":amazon")||{};
    for(const v of p.product_variants||[]){
     const fkv=variantMap.get(v.id+":flipkart")||{};const amv=variantMap.get(v.id+":amazon")||{};
     const b=(v.inventory_balances||[])[0]||{};
     const imgs=Array.isArray(am.image_urls)&&am.image_urls.length?am.image_urls:(Array.isArray(fk.image_urls)?fk.image_urls:[]);
     loaded.push({
      id:v.id,modelId:p.id,name:p.name,brand:p.brands?.name||"",sku:v.sku,audience:p.audience||"unisex",type:p.footwear_type||"Other",category:p.categories?.name||"",
      size:v.sizes?.size_label||"",color:v.colors?.name||"",mrp:Number(v.mrp)||0,price:Number(v.selling_price)||0,cost:Number(v.cost_price)||0,
      stock:Math.max(0,Number(b.on_hand_qty||0)-Number(b.reserved_qty||0)-Number(b.damaged_qty||0)),reorder:Number(v.reorder_level)||0,imageUrl:imgs[0]||"",
      modelNumber:p.model_number||"",description:p.description||"",material:"",closureType:"",pattern:"",soleMaterial:"",heelHeight:"",occasion:"",idealFor:"",toeShape:"",heelType:"",ankleHeight:"",warranty:"",salesPackage:"",genericName:am.generic_name||fk.generic_name||"",
      hsnCode:p.hsn_code||"",gstRate:Number(v.gst_rate??p.default_gst_rate)||0,taxCode:fk.tax_code||"",countryOfOrigin:am.country_of_origin||fk.country_of_origin||"India",
      manufacturerName:am.manufacturer_name||fk.manufacturer_name||"",manufacturerAddress:am.manufacturer_address||fk.manufacturer_address||"",packerName:am.packer_name||fk.packer_name||"",packerAddress:am.packer_address||fk.packer_address||"",importerName:am.importer_name||fk.importer_name||"",importerAddress:am.importer_address||fk.importer_address||"",
      brandApprovalReference:fk.brand_authorization_reference||am.brand_authorization_reference||"",packageWeight:String(am.package_weight_kg||fk.package_weight_kg||""),packageLength:String(am.package_length_cm||fk.package_length_cm||""),packageWidth:String(am.package_width_cm||fk.package_width_cm||""),packageHeight:String(am.package_height_cm||fk.package_height_cm||""),
      fulfilmentProfile:fk.fulfillment_profile||"",dispatchSla:String(fk.dispatch_sla_days||""),shippingProvider:fk.shipping_provider||"",procurementType:fk.procurement_type||"",shippingFee:String(fk.shipping_fee||""),flipkartFsn:fkv.external_product_id||fk.external_product_id||"",flipkartListingId:"",amazonAsin:amv.asin||am.asin||"",
      amazonProductType:am.product_type||"",amazonItemTypeKeyword:am.item_type_keyword||"",amazonBrowseNode:am.browse_node_id||"",amazonExternalProductId:amv.external_product_id||am.external_product_id||"",amazonExternalProductIdType:amv.external_product_id_type||am.external_product_id_type||"",amazonManufacturerPartNumber:am.manufacturer_part_number||"",amazonModelName:am.model_name||"",amazonTargetGender:am.target_gender||"",amazonAgeRange:am.age_range_description||"",amazonSizeSystem:am.size_system||"India",amazonSizeClass:am.size_class||"",amazonVariationTheme:amv.variation_theme||am.variation_theme||"",amazonParentSku:amv.parent_seller_sku||am.parent_seller_sku||"",amazonFulfilmentChannel:amv.fulfillment_channel||am.fulfillment_channel||"DEFAULT",amazonConditionType:"new_new",amazonBulletPoints:Array.isArray(am.bullet_points)?am.bullet_points.join("\n"):"",amazonSearchTerms:am.search_terms||"",additionalImageUrls:imgs.slice(1).join("\n"),marketplaceAttributes:JSON.stringify(fk.category_attributes||{}),amazonAttributes:JSON.stringify(am.category_attributes||{})
     });
    }
   }
   setStore(current=>({...current,products:loaded}));setWorkspaceLoading(false);
  })().catch(error=>{if(mounted){setAuthError(error instanceof Error?error.message:"Unexpected database error.");setWorkspaceLoading(false);}});
  return ()=>{mounted=false;};
 },[supabase,session?.user.id]);
 const update=(name:string,value:string)=>setValues(v=>({...v,[name]:value}));
 const reset=()=>{setValues({});setShowForm(false);};
 const addMovement=(product:Product,quantity:number,reason:string,source:string)=>({id:id(),product:product.name,quantity,reason,source,date:new Date().toISOString()});
 const filteredProducts=useMemo(()=>store.products.filter(p=>[p.name,p.brand,p.sku,p.size,p.color].join(" ").toLowerCase().includes(query.toLowerCase())),[store.products,query]);
 const salesToday=store.sales.filter(s=>s.date===today());
 const salesValue=salesToday.reduce((a,s)=>a+s.total,0);
 const grossProfit=store.sales.reduce((a,s)=>{const p=store.products.find(x=>x.id===s.product);return a+s.quantity*(s.unitPrice-(p?.cost??0));},0);
 const stockUnits=store.products.reduce((a,p)=>a+p.stock,0);
 const lowStock=store.products.filter(p=>p.stock<=p.reorder);
 const allSales=store.sales.reduce((a,s)=>a+s.total,0);
 const setPage=(t:Tab)=>{setTab(t);setQuery("");setNotice("");reset();};
 const notify=(s:string)=>{setNotice(s);setShowForm(false);setValues({});};
 const startForm=(defaults:Values={})=>{setValues(defaults);setShowForm(true);setNotice("");};
 const saveProduct=async (e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();
  const modelId=id();
  const lines=(values.variantRows||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const variants=lines.length?lines.map(line=>{
    const [sku,size,color,cost,mrp,price,stock,reorder]=line.split("|").map(x=>x.trim());
    return {sku,size,color,cost,mrp,price,stock,reorder};
  }):[{sku:values.sku,size:values.size,color:values.color,cost:values.cost,mrp:values.mrp,price:values.price,stock:values.stock,reorder:values.reorder}];
  if(!values.name?.trim()||!values.brand?.trim()||!values.category?.trim()){setNotice("Product name, brand and category are required.");return;}
  if(variants.some(v=>!v.sku||!v.size||!v.color||!v.mrp||!v.price)){setNotice("Each variant row needs SKU, size, colour, MRP and selling price.");return;}
  const skus=variants.map(v=>v.sku.toLowerCase());
  if(new Set(skus).size!==skus.length||store.products.some(x=>skus.includes(x.sku.toLowerCase()))){setNotice("A variant SKU is duplicated. Every size/colour combination must have a unique SKU.");return;}
  for(const key of ["marketplaceAttributes","amazonAttributes"]){if(values[key]?.trim()){try{const parsed=JSON.parse(values[key]);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error();}catch{setNotice(key==="marketplaceAttributes"?"Flipkart category attributes must be valid JSON.":"Amazon category attributes must be valid JSON.");return;}}}
  const shared={
    modelId,name:values.name.trim(),brand:values.brand.trim(),audience:values.audience||"Unisex",type:values.type||"Other",
    category:values.category.trim(),modelNumber:values.modelNumber||"",description:values.description||"",material:values.material||"",
    closureType:values.closureType||"",pattern:values.pattern||"",soleMaterial:values.soleMaterial||"",heelHeight:values.heelHeight||"",
    occasion:values.occasion||"",idealFor:values.idealFor||"",toeShape:values.toeShape||"",heelType:values.heelType||"",ankleHeight:values.ankleHeight||"",
    warranty:values.warranty||"",salesPackage:values.salesPackage||"",genericName:values.genericName||"",
    hsnCode:values.hsnCode||"",gstRate:number(values.gstRate),taxCode:values.taxCode||"",countryOfOrigin:values.countryOfOrigin||"India",
    manufacturerName:values.manufacturerName||"",manufacturerAddress:values.manufacturerAddress||"",packerName:values.packerName||"",
    packerAddress:values.packerAddress||"",importerName:values.importerName||"",importerAddress:values.importerAddress||"",
    brandApprovalReference:values.brandApprovalReference||"",packageWeight:values.packageWeight||"",packageLength:values.packageLength||"",
    packageWidth:values.packageWidth||"",packageHeight:values.packageHeight||"",fulfilmentProfile:values.fulfilmentProfile||"",
    dispatchSla:values.dispatchSla||"",shippingProvider:values.shippingProvider||"",procurementType:values.procurementType||"",
    shippingFee:values.shippingFee||"",flipkartFsn:values.flipkartFsn||"",flipkartListingId:values.flipkartListingId||"",
    amazonAsin:values.amazonAsin||"",amazonProductType:values.amazonProductType||"",amazonItemTypeKeyword:values.amazonItemTypeKeyword||"",amazonBrowseNode:values.amazonBrowseNode||"",amazonExternalProductId:values.amazonExternalProductId||"",amazonExternalProductIdType:values.amazonExternalProductIdType||"",amazonManufacturerPartNumber:values.amazonManufacturerPartNumber||"",amazonModelName:values.amazonModelName||"",amazonTargetGender:values.amazonTargetGender||"",amazonAgeRange:values.amazonAgeRange||"",amazonSizeSystem:values.amazonSizeSystem||"India",amazonSizeClass:values.amazonSizeClass||"",amazonVariationTheme:values.amazonVariationTheme||"",amazonParentSku:values.amazonParentSku||"",amazonFulfilmentChannel:values.amazonFulfilmentChannel||"DEFAULT",amazonConditionType:values.amazonConditionType||"new_new",amazonBulletPoints:values.amazonBulletPoints||"",amazonSearchTerms:values.amazonSearchTerms||"",imageUrl:values.imageUrl||"",additionalImageUrls:values.additionalImageUrls||"",
    marketplaceAttributes:values.marketplaceAttributes||"",amazonAttributes:values.amazonAttributes||""
  };
  const created:Product[]=variants.map(v=>({...shared,id:id(),sku:v.sku,size:v.size,color:v.color,mrp:number(v.mrp),price:number(v.price),cost:number(v.cost),stock:number(v.stock),reorder:number(v.reorder)}));
  if(created.some(p=>p.stock<0||p.cost<0||p.mrp<0||p.price<0||p.reorder<0)){setNotice("Variant quantities and prices cannot be negative.");return;}
  if(supabase&&orgId){
   const imageUrls=[values.imageUrl,...(values.additionalImageUrls||"").split(/\r?\n/)].map(x=>x.trim()).filter(Boolean);
   const parseJson=(raw:string)=>raw.trim()?JSON.parse(raw):{};
   const common={country_of_origin:values.countryOfOrigin||"India",manufacturer_name:values.manufacturerName||"",manufacturer_address:values.manufacturerAddress||"",packer_name:values.packerName||"",packer_address:values.packerAddress||"",importer_name:values.importerName||"",importer_address:values.importerAddress||"",brand_authorization_reference:values.brandApprovalReference||"",package_weight_kg:values.packageWeight||null,package_length_cm:values.packageLength||null,package_width_cm:values.packageWidth||null,package_height_cm:values.packageHeight||null,image_urls:imageUrls};
   const marketplaceDetails=[
    {marketplace:"flipkart",...common,tax_code:values.taxCode||"",fulfillment_profile:values.fulfilmentProfile||"",dispatch_sla_days:values.dispatchSla||null,shipping_provider:values.shippingProvider||"",procurement_type:values.procurementType||"",shipping_fee:values.shippingFee||null,external_product_id:values.flipkartFsn||"",category_attributes:parseJson(values.marketplaceAttributes||""),variants:variants.map(v=>({seller_sku:v.sku,external_product_id:values.flipkartFsn||"",color_name:v.color,size_label:v.size,offer_price:number(v.price),list_price:number(v.mrp)}))},
    {marketplace:"amazon",...common,product_type:values.amazonProductType||"",item_type_keyword:values.amazonItemTypeKeyword||"",browse_node_id:values.amazonBrowseNode||"",external_product_id:values.amazonExternalProductId||"",external_product_id_type:values.amazonExternalProductIdType||"",asin:values.amazonAsin||"",manufacturer_part_number:values.amazonManufacturerPartNumber||"",model_name:values.amazonModelName||values.modelNumber||"",target_gender:values.amazonTargetGender||"",age_range_description:values.amazonAgeRange||"",size_system:values.amazonSizeSystem||"India",size_class:values.amazonSizeClass||"",variation_theme:values.amazonVariationTheme||"",parent_seller_sku:values.amazonParentSku||"",fulfillment_channel:values.amazonFulfilmentChannel||"DEFAULT",bullet_points:(values.amazonBulletPoints||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean),search_terms:values.amazonSearchTerms||"",category_attributes:parseJson(values.amazonAttributes||""),variants:variants.map(v=>({seller_sku:v.sku,asin:values.amazonAsin||"",external_product_id:values.amazonExternalProductId||"",external_product_id_type:values.amazonExternalProductIdType||"",parent_seller_sku:values.amazonParentSku||"",variation_theme:values.amazonVariationTheme||"",color_name:v.color,size_label:v.size,size_map:values.amazonSizeClass||"",offer_price:number(v.price),list_price:number(v.mrp),fulfillment_channel:values.amazonFulfilmentChannel||"DEFAULT"}))}
   ];
   const {data:productId,error}=await supabase.rpc("create_product_with_marketplace_details",{p_org_id:orgId,p_product:{product_code:values.modelNumber?.trim()||variants[0].sku,model_number:values.modelNumber||null,name:values.name.trim(),brand:values.brand.trim(),category:values.category.trim(),audience:(values.audience||"Unisex").toLowerCase(),footwear_type:values.type||"Other",description:values.description||"",hsn_code:values.hsnCode||"",default_gst_rate:number(values.gstRate),image_urls:imageUrls},p_variants:variants.map(v=>({sku:v.sku,size_label:v.size,color_name:v.color,cost_price:number(v.cost),mrp:number(v.mrp),selling_price:number(v.price),gst_rate:number(values.gstRate),reorder_level:number(v.reorder),opening_qty:number(v.stock)})),p_marketplace_details:marketplaceDetails});
   if(error||!productId){setNotice("Product was not saved to Supabase: "+(error?.message||"No product ID returned."));return;}
   const {data:dbVariants,error:variantError}=await supabase.from("product_variants").select("id,sku").eq("org_id",orgId).eq("product_id",productId);
   if(variantError){setNotice("Product was created, but its variants could not be reloaded: "+variantError.message);return;}
   const idBySku=new Map((dbVariants||[]).map(v=>[v.sku,v.id]));
   const persisted=created.map(p=>({...p,id:idBySku.get(p.sku)||p.id,modelId:productId}));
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
 const savePurchase=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product first.");return;}const qty=number(values.quantity),cost=number(values.unitCost);if(qty<=0||cost<0){setNotice("Enter a valid quantity and unit cost.");return;}const status=values.status||"Received";const receivedQty=status==="Received"?qty:status==="Partially received"?number(values.receivedQuantity):0;if(receivedQty<0||receivedQty>qty||(status==="Partially received"&&receivedQty===0)){setNotice("Enter a received quantity greater than zero and no more than the ordered quantity.");return;}const purchase:Purchase={id:id(),supplier:values.supplier||"Unassigned",product:p.name,quantity:qty,receivedQuantity:receivedQty,unitCost:cost,total:qty*cost,date:values.date||today(),status};setStore(s=>({...s,purchases:[purchase,...s.purchases],products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock+receivedQty,cost:receivedQty?cost:x.cost}:x),movements:receivedQty?[addMovement(p,receivedQty,"Purchase receipt",purchase.id),...s.movements]:s.movements}));notify(receivedQty?`Purchase recorded. ${receivedQty} units received into stock.`:"Purchase order recorded. Stock has not been increased.");};
 const saveAdjustment=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product.");return;}const qty=number(values.quantity);if(!qty||p.stock+qty<0){setNotice("Adjustment must be non-zero and cannot make stock negative.");return;}setStore(s=>({...s,products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock+qty}:x),movements:[addMovement(p,qty,values.reason||"Manual adjustment","Adjustment"),...s.movements]}));notify("Inventory adjustment saved.");};
 const saveSale=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const p=store.products.find(x=>x.id===values.product);if(!p){setNotice("Select a product.");return;}const qty=number(values.quantity),price=number(values.unitPrice||String(p.price)),taxRate=values.billType==="GST"?number(values.taxRate):0;if(qty<=0||qty>p.stock){setNotice(`Insufficient stock. Available quantity: ${p.stock}.`);return;}const subtotal=qty*price,tax=subtotal*taxRate/100;const sale:Sale={id:id(),product:p.name,quantity:qty,unitPrice:price,subtotal,tax,total:subtotal+tax,payment:values.payment||"Cash",billType:values.billType||"Non-GST",customer:values.customer||"Walk-in",date:today()};setStore(s=>({...s,sales:[sale,...s.sales],products:s.products.map(x=>x.id===p.id?{...x,stock:x.stock-qty}:x),movements:[addMovement(p,-qty,"POS sale",sale.id),...s.movements]}));notify(`Sale saved. Total ${money(sale.total)}. Stock reduced by ${qty}.`);};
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
  <div className="form-help">Enter one sellable SKU per line, using: SKU | Size | Colour | Cost | MRP | Selling price | Opening stock | Reorder level. Each line creates a stock-tracked variant under this product model.</div>
  <label className="field field-wide"><span>Variant rows (one per size / colour)</span><textarea name="variantRows" rows={5} value={values.variantRows||""} placeholder={"VJS-HEEL-07-BLK | 7 | Black | 180 | 420 | 420 | 5 | 2\nVJS-HEEL-08-BLK | 8 | Black | 180 | 420 | 420 | 4 | 2"} onChange={e=>update("variantRows",e.target.value)}/></label>
  <Field label="SKU (single-variant shortcut)" name="sku" value={values.sku||""} onChange={update} placeholder="Used if variant rows are empty"/>
  <Field label="Size (single-variant shortcut)" name="size" value={values.size||""} onChange={update}/>
  <Field label="Colour (single-variant shortcut)" name="color" value={values.color||""} onChange={update}/>
  <div className="form-section-title">03 · Tax and compliance</div>
  <Field label="HSN code" name="hsnCode" value={values.hsnCode||""} onChange={update}/>
  <Field label="GST rate (%)" name="gstRate" type="number" value={values.gstRate||""} onChange={update}/>
  <Field label="Flipkart tax code (e.g. GST_Footwear)" name="taxCode" value={values.taxCode||""} onChange={update}/>
  <Field label="Country of origin" name="countryOfOrigin" value={values.countryOfOrigin||"India"} onChange={update}/>
  <Field label="Manufacturer name" name="manufacturerName" value={values.manufacturerName||""} onChange={update}/>
  <Field label="Manufacturer full address" name="manufacturerAddress" value={values.manufacturerAddress||""} onChange={update}/>
  <Field label="Packer name" name="packerName" value={values.packerName||""} onChange={update}/>
  <Field label="Packer full address" name="packerAddress" value={values.packerAddress||""} onChange={update}/>
  <Field label="Importer name (if applicable)" name="importerName" value={values.importerName||""} onChange={update}/>
  <Field label="Importer full address (if applicable)" name="importerAddress" value={values.importerAddress||""} onChange={update}/>
  <Field label="Brand approval / LOA reference" name="brandApprovalReference" value={values.brandApprovalReference||""} onChange={update}/>
  <div className="form-section-title">04 · Packaging and fulfilment</div>
  <Field label="Package weight (kg)" name="packageWeight" type="number" value={values.packageWeight||""} onChange={update}/>
  <Field label="Package length (cm)" name="packageLength" type="number" value={values.packageLength||""} onChange={update}/>
  <Field label="Package width (cm)" name="packageWidth" type="number" value={values.packageWidth||""} onChange={update}/>
  <Field label="Package height (cm)" name="packageHeight" type="number" value={values.packageHeight||""} onChange={update}/>
  <Choice label="Fulfilment profile" name="fulfilmentProfile" value={values.fulfilmentProfile||"Seller fulfilled"} options={["Seller fulfilled","Flipkart fulfilled","Smart Fulfilment","Not decided"]} onChange={update}/>
  <Field label="Dispatch SLA (days)" name="dispatchSla" type="number" value={values.dispatchSla||""} onChange={update}/>
  <Field label="Shipping provider" name="shippingProvider" value={values.shippingProvider||""} onChange={update}/>
  <Choice label="Procurement type" name="procurementType" value={values.procurementType||"Own inventory"} options={["Own inventory","Made to order","Just in time","Not decided"]} onChange={update}/>
  <Field label="Shipping fee (₹, if applicable)" name="shippingFee" type="number" value={values.shippingFee||""} onChange={update}/>
  <div className="form-section-title">05 · Marketplace identifiers and media</div>
  <Field label="Flipkart FSN (existing catalogue match)" name="flipkartFsn" value={values.flipkartFsn||""} onChange={update}/>
  <Field label="Flipkart seller listing ID" name="flipkartListingId" value={values.flipkartListingId||""} onChange={update}/>
  <Field label="Amazon ASIN (existing catalogue match)" name="amazonAsin" value={values.amazonAsin||""} onChange={update}/>
  <div className="form-section-title">06 · Amazon listing attributes</div>
  <div className="form-help">Amazon listing requirements vary by product type and India marketplace. Select the product type and retain the current Product Type Definitions schema/attributes from Seller Central or SP-API before submission. These fields are for mapping and readiness; they do not publish a listing.</div>
  <Field label="Amazon product type" name="amazonProductType" value={values.amazonProductType||""} onChange={update} placeholder="Use the exact Amazon product type"/>
  <Field label="Item type keyword" name="amazonItemTypeKeyword" value={values.amazonItemTypeKeyword||""} onChange={update}/>
  <Field label="Browse node ID" name="amazonBrowseNode" value={values.amazonBrowseNode||""} onChange={update}/>
  <Field label="External product ID (EAN / UPC / GTIN)" name="amazonExternalProductId" value={values.amazonExternalProductId||""} onChange={update}/>
  <Choice label="External product ID type" name="amazonExternalProductIdType" value={values.amazonExternalProductIdType||"EAN"} options={["EAN","GTIN","UPC","GCID","Exemption"]} onChange={update}/>
  <Field label="Manufacturer part number" name="amazonManufacturerPartNumber" value={values.amazonManufacturerPartNumber||""} onChange={update}/>
  <Field label="Model name" name="amazonModelName" value={values.amazonModelName||values.name||""} onChange={update}/>
  <Choice label="Target gender" name="amazonTargetGender" value={values.amazonTargetGender||"Unisex"} options={["Male","Female","Unisex"]} onChange={update}/>
  <Field label="Age range description" name="amazonAgeRange" value={values.amazonAgeRange||""} onChange={update}/>
  <Choice label="Size system" name="amazonSizeSystem" value={values.amazonSizeSystem||"India"} options={["India","UK","US","EU","Asia"]} onChange={update}/>
  <Field label="Size class / size map" name="amazonSizeClass" value={values.amazonSizeClass||""} onChange={update}/>
  <Field label="Variation theme" name="amazonVariationTheme" value={values.amazonVariationTheme||""} onChange={update} placeholder="Use an allowed theme from the product-type schema"/>
  <Field label="Parent seller SKU (for child variants)" name="amazonParentSku" value={values.amazonParentSku||""} onChange={update}/>
  <Choice label="Fulfilment channel" name="amazonFulfilmentChannel" value={values.amazonFulfilmentChannel||"DEFAULT"} options={["DEFAULT","AMAZON_IN","MFN"]} onChange={update}/>
  <Choice label="Condition type" name="amazonConditionType" value={values.amazonConditionType||"new_new"} options={["new_new","used_like_new","used_very_good","used_good","used_acceptable"]} onChange={update}/>
  <label className="field field-wide"><span>Bullet points (one per line)</span><textarea name="amazonBulletPoints" rows={4} value={values.amazonBulletPoints||""} onChange={e=>update("amazonBulletPoints",e.target.value)}/></label>
  <label className="field field-wide"><span>Search terms / backend keywords</span><textarea name="amazonSearchTerms" rows={2} value={values.amazonSearchTerms||""} onChange={e=>update("amazonSearchTerms",e.target.value)}/></label>
  <label className="field field-wide"><span>Amazon category attributes (JSON from Product Type Definitions)</span><textarea name="amazonAttributes" rows={6} value={values.amazonAttributes||""} placeholder={'{"item_name":[{"value":"Product title"}],"bullet_point":[{"value":"Feature one"}] }'} onChange={e=>update("amazonAttributes",e.target.value)}/></label>
  <Field label="Primary product image URL"  name="imageUrl" value={values.imageUrl||""} onChange={update}/>
  <label className="field field-wide"><span>Additional image URLs (one HTTPS URL per line)</span><textarea name="additionalImageUrls" rows={3} value={values.additionalImageUrls||""} onChange={e=>update("additionalImageUrls",e.target.value)}/></label>
  <label className="field field-wide"><span>Additional Flipkart category attributes (JSON)</span><textarea name="marketplaceAttributes" rows={4} value={values.marketplaceAttributes||""} placeholder={'{"sizeChart":"India","upperMaterial":"Synthetic","occasion":"Casual"}'} onChange={e=>update("marketplaceAttributes",e.target.value)}/></label>
  </>;
 if(tab==="Suppliers")body=<><Field label="Supplier / company name" name="name" value={values.name||""} onChange={update} required/><Field label="Contact person" name="contact" value={values.contact||""} onChange={update}/><Field label="Phone" name="phone" value={values.phone||""} onChange={update}/><Field label="Email" name="email" value={values.email||""} onChange={update}/><Field label="GSTIN" name="gstin" value={values.gstin||""} onChange={update}/><Field label="Opening balance (₹)" name="balance" type="number" value={values.balance||"0"} onChange={update}/></>;
 if(tab==="Customers")body=<><Field label="Customer name" name="name" value={values.name||""} onChange={update} required/><Field label="Phone" name="phone" value={values.phone||""} onChange={update}/><Field label="Email" name="email" value={values.email||""} onChange={update}/><Field label="Notes" name="notes" value={values.notes||""} onChange={update}/></>;
 if(tab==="Staff")body=<><Field label="Staff name" name="name" value={values.name||""} onChange={update} required/><Field label="Email" name="email" value={values.email||""} onChange={update} required/><Choice label="Role" name="role" value={values.role||"Cashier"} options={["Owner","Admin","Manager","Cashier","Inventory","Purchase"]} onChange={update}/></>;
 if(tab==="Purchases")body=<><Choice label="Supplier" name="supplier" value={values.supplier||""} options={["",...store.suppliers.map(s=>s.name)]} onChange={update}/><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/>{values.product&&<p className="hint">{store.products.find(p=>p.id===values.product)?.sku}</p>}<Field label="Quantity" name="quantity" type="number" value={values.quantity||"1"} onChange={update} required/><Field label="Unit cost (₹)" name="unitCost" type="number" value={values.unitCost||""} onChange={update} required/><Field label="Purchase date" name="date" type="date" value={values.date||today()} onChange={update}/><Choice label="Receipt status" name="status" value={values.status||"Received"} options={["Received","Ordered","Partially received"]} onChange={update}/>{values.status==="Partially received"&&<Field label="Quantity received now" name="receivedQuantity" type="number" value={values.receivedQuantity||""} onChange={update} required/>}</>;
 if(tab==="Inventory")body=<><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/><Field label="Adjustment (+/- units)" name="quantity" type="number" value={values.quantity||""} onChange={update} required/><Choice label="Reason" name="reason" value={values.reason||"Stock count correction"} options={["Stock count correction","Damaged stock","Found stock","Write-off","Transfer in","Transfer out"]} onChange={update}/></>;
 if(tab==="Sales & POS")body=<><ProductChoice label="Product / SKU" name="product" value={values.product||""} products={store.products} onChange={update}/>{values.product&&<p className="hint">Available: {store.products.find(p=>p.id===values.product)?.stock} · List price: {money(store.products.find(p=>p.id===values.product)?.price||0)}</p>}<Field label="Quantity" name="quantity" type="number" value={values.quantity||"1"} onChange={update} required/><Field label="Unit selling price (₹)" name="unitPrice" type="number" value={values.unitPrice||String(store.products.find(p=>p.id===values.product)?.price||"")} onChange={update}/><Choice label="Bill type" name="billType" value={values.billType||"Non-GST"} options={["Non-GST","GST"]} onChange={update}/>{values.billType==="GST"&&<Field label="Tax rate (%) — confirm applicable rate" name="taxRate" type="number" value={values.taxRate||"0"} onChange={update}/>}<Choice label="Payment method" name="payment" value={values.payment||"Cash"} options={["Cash","UPI","Card","Bank transfer","Credit"]} onChange={update}/><Choice label="Customer" name="customer" value={values.customer||"Walk-in"} options={["Walk-in",...store.customers.map(c=>c.name)]} onChange={update}/></>;
 return <form className="form-card" onSubmit={tab==="Products"?saveProduct:tab==="Suppliers"?saveSupplier:tab==="Customers"?saveCustomer:tab==="Staff"?saveStaff:tab==="Purchases"?savePurchase:tab==="Inventory"?saveAdjustment:saveSale}><div className="form-grid">{body}</div><div className="form-actions"><button type="button" className="button secondary" onClick={reset}>Cancel</button><button type="submit" className="button primary">{tab==="Sales & POS"?"Complete sale":tab==="Inventory"?"Save adjustment":"Save record"}</button></div></form>;
 };
 const searchBox=<input className="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search this list…"/>;
 const headerAction=(label:string,fn:()=>void)=><button className="button primary" onClick={fn}>＋ {label}</button>;
 const renderContent=()=>{
 if(tab==="Dashboard")return <><div className="metric-grid"><Metric label="Today's sales" value={money(salesValue)} note={`${salesToday.length} transactions today`} icon="↗"/><Metric label="Gross profit (recorded)" value={money(grossProfit)} note="Sales less current product cost basis" icon="◈"/><Metric label="Units in stock" value={String(stockUnits)} note={`${store.products.length} product SKUs`} icon="▤"/><Metric label="Low-stock SKUs" value={String(lowStock.length)} note="At or below reorder threshold" icon="!" /></div><div className="two-col"><section className="panel"><PanelTitle title="Recent sales" description="Latest completed POS transactions" action={<button className="text-button" onClick={()=>setPage("Sales & POS")}>Open POS →</button>}/>{store.sales.length?<DataTable headers={["Receipt","Product","Qty","Total"]}>{store.sales.slice(0,6).map(s=><tr key={s.id}><td>{s.id.slice(0,8).toUpperCase()}</td><td>{s.product}</td><td>{s.quantity}</td><td>{money(s.total)}</td></tr>)}</DataTable>:<Empty title="No sales recorded yet" detail="Complete a POS sale to see it here."/>}</section><section className="panel"><PanelTitle title="Stock alerts" description="Products requiring attention"/>{lowStock.length?<DataTable headers={["SKU / Product","On hand"]}>{lowStock.slice(0,6).map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.sku}</small></td><td><span className="pill warning">{p.stock} left</span></td></tr>)}</DataTable>:<Empty title="No low-stock alerts" detail="Add products and set reorder levels to monitor stock."/>}</section></div><section className="panel"><PanelTitle title="Getting started" description="A suggested setup sequence"/><div className="steps"><span>01 · Add product SKUs</span><span>02 · Add suppliers</span><span>03 · Record purchases</span><span>04 · Start billing at POS</span></div></section></>;
 if(tab==="Products")return <section className="panel"><PanelTitle title="Product catalogue" description="Product models with stock-tracked size/colour SKUs and marketplace data." action={headerAction("Add product model",()=>startForm())}/>{searchBox}{showForm&&renderForm()}{store.products.length?<DataTable headers={["SKU","Product / model","Brand","Category","Size / colour","MRP","Selling","Stock","Flipkart data"]}>{filteredProducts.map(p=><tr key={p.id}><td className="mono">{p.sku}</td><td><strong>{p.name}</strong><small>{p.modelNumber||p.type}</small></td><td>{p.brand}</td><td>{p.category||"—"}</td><td>{p.size} / {p.color}</td><td>{money(p.mrp)}</td><td>{money(p.price)}</td><td><span className={p.stock<=p.reorder?"pill warning":"pill"}>{p.stock}</span></td><td><span className={p.hsnCode&&p.taxCode&&p.countryOfOrigin&&p.manufacturerName&&p.manufacturerAddress&&p.packerName&&p.packerAddress&&p.packageWeight&&p.packageLength&&p.packageWidth&&p.packageHeight?"pill success":"pill warning"}>{p.hsnCode&&p.taxCode&&p.countryOfOrigin&&p.manufacturerName&&p.manufacturerAddress&&p.packerName&&p.packerAddress&&p.packageWeight&&p.packageLength&&p.packageWidth&&p.packageHeight?"Common details complete":"Details pending"}</span></td></tr>)}</DataTable>:<Empty title="No products yet" detail="Add a product model and one or more size/colour SKU variants to start managing stock."/>}</section>;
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
