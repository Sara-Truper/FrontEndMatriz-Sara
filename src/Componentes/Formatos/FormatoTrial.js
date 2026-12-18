import { useState, useEffect, useRef } from 'react';
import { BUs , razonSocial, tipoOrden,centro, cambios, almacenManual, responsableProvsAlternos} from '../materialReutilizable/RangosReusables';
import ClientesService from '../../service/ClientesService';
import html2pdf from 'html2pdf.js'; // jsPDF instalado en html2pdf
import { CircularProgress, Stack} from '@mui/material';
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

function FormatoTrial() {
  const celdaTabla= useRef({});
  const [loading, setLoading] = useState(false);
  const [siguiente, setSiguiente]=useState(false);
  const [listaCPag, setListaCPag] = useState([]);
  const [descripciones, setDescripciones] = useState({})
  const [folioBusqueda, setFolioBusqueda] = useState(''); 
  const [registrosGuardados, setRegistrosGuardados]=useState([]);
  const pdf=useRef();
  const [fabricas, setFabricas] = useState([]);
  const [listaSellos, setListaSellos] = useState([]);
  const [listaCodigos, setListaCodigos]=useState([]);
  const [listaPrecios, setListaPrecios]=useState([]);
  const [arancel, setArancel]=useState([]);
  const [imagenTC, setImagenTC]=useState(null);
  const [precioManual, setPrecioManual]=useState(false);
  const[verTabla, setVerTabla]=useState(false);
  const [toastState, setToastState] = useState({show: false, titulo: '', comentario: ''});
  const fila = { codigo: '', clave: '', cantidad: '', diasInventario: '', precioUnitarioFabrica: '', precioUnitarioMontoTotal: '', montoTotalFabrica:'', montoTotal:'', almacenM:''};
  const sellos = [['Sello 1', 'Sello 2', 'Sello 3', 'Sello 4'],['Sello 5', 'Sello 6','Sello 7', 'Sello 8'],['Sello 9', 'Sello 10', 'Sello 23', 'Sello 100'
  ],['Sello 120', 'Sello 121', 'Sello 123','Sello 128'],[ 'Sello 218', 'Sello 231','Sello 124']];

  const [formData, setFormData] = useState({
    folio:'',bu: '', responsable: '', fecha: new Date().toLocaleDateString('es-MX'), nombreProveedor:'', 
    claveProveedor: '', terminoPago: '', moneda: '', noFabrica: '', nombreFabrica: '', spec: '', 
    razonSocial: '', tipoOrden: '', tipoContenedor: '', pod:'', almacen: '', puertoEmbarque: '', centro: '', 
    sellos: {}, claveProveedorCruce: '', terminoPagoCruce: '', c_pag: '', descripcionCondPago: '', autorizaciondireccion:[],
  });
  const [anexoSpec, setAnexoSpec]=useState(false);
  const [filasSpec, setFilasSpec]=useState([{codigoSpec:"", descripcionSpec:""}]);

  useEffect(() => {
    let urltemp=null;
    ClientesService.getSellosAll().then((response) => {
      setListaSellos(response.data || []);
    }).catch((error) => console.error("Error:", error));

    ClientesService.getCodigosAll().then((response)=>{
      setListaCodigos(response.data || []);
    }).catch((error)=> console.error("Error:",error));

    ClientesService.getPreciosAll().then((response)=>{
      setListaPrecios(response.data || []);
    }).catch((error)=> console.error("Error:",error));

    ClientesService.getArancel().then((response)=>{
      setArancel(response.data || []);
    }).catch((error)=> console.error("Error:",error));

    ClientesService.getImagenTipoDeCambioTrial().then((response)=>{
      urltemp= URL.createObjectURL(response.data)
      setImagenTC(urltemp);
    }).catch((error)=> console.error("Error:", error));
    return () => {
    if (urltemp) {
      URL.revokeObjectURL(urltemp);
    }
  };
  }, []);

  useEffect(() => {
     if (!formData.noSap || formData.noSap === ""){
      setFormData(prev => ({
        ...prev, nombreProveedor: '', moneda: '', claveProveedor: '', terminoPago: '', noFabrica: '',
        nombreFabrica: '', claveProveedorCruce: '', terminoPagoCruce: '',
      }));
      return;
    }
    ClientesService.getproveedoresall().then((response) => {
      const listaProveedores = response.data || [];
      const pMap = listaProveedores.find(p => {
      return (p.noProveedor) && String(p.noProveedor).trim() === String(formData.noSap).trim();});

      let numeroFabrica=formData.noFabrica;
      let nombreAFabrica=formData.nombreFabrica;
      if (!numeroFabrica){
        numeroFabrica=(String(formData.noSap).startsWith("72")) ? "77" : (String(formData.noSap).startsWith("71")) ? "N/A" :"";
        nombreAFabrica=(String(formData.noSap).startsWith("71")) ? "N/A" : "";
      }
      alert("Validar negociación de los términos de pago vs Supplier information");
      if(pMap){
        const terminoCruce = pMap.terminos_de_pago || '';
        setFormData(prev => {
          const esAnexo = prev.claveProveedor==="ANEXO";
          return{
            ...prev, nombreProveedor: pMap.proveedor || '', moneda: pMap.moneda || '', puertoEmbarque: pMap.puerto || '',
          terminoPago: terminoCruce, noFabrica: numeroFabrica, nombreFabrica:prev.nombreFabrica ||nombreAFabrica,
          claveProveedorCruce: pMap.c_pag || pMap.claves || '', terminoPagoCruce: terminoCruce,
          claveProveedor: esAnexo ? "ANEXO" : (pMap.c_pag || pMap.claves || ''),
          terminoPago: esAnexo ? "ANEXO" : terminoCruce
          }
        });
      }}).catch((error) => console.error("Error:", error));
    ClientesService.getFabricasByProveedor(formData.noSap).then((res) => {
    const listaFabricasBD = res.data || [];
    setFabricas(listaFabricasBD);
    }).catch((err) => console.error("Error:", err));
  }, [formData.noSap])

  useEffect(()=>{
    const folioInicial=async()=>{
      if(!formData.id){
        try{
          const response=await ClientesService.getSiguienteFolioTrial(formData.bu)
          setFormData(prev=>({...prev, folio:response.data}))
        }catch(error){
          console.error("Error: "+error);
        }
      }
    }; folioInicial();
  },[formData.bu, formData.id])

  const handleFabricaChange = (e) => {
    const sapFabricaSeleccionado = e.target.value;
    if (sapFabricaSeleccionado===""){
      setFormData(prev => ({ ...prev, nombreFabrica: '' }));
      return;
    }
    ClientesService.getNombreFabrica(formData.noSap, sapFabricaSeleccionado).then((res) => {
      setFormData(prev => ({
        ...prev,noFabrica: sapFabricaSeleccionado, nombreFabrica: res.data || ''
      }));
      //console.log(formData.noFabrica)
    }).catch((err) => console.error("Error:", err));
  }

  const handleChange = async(e) => {
    const { id, value } = e.target;
    setFormData((prev) => {
      return {
        ...prev,
        [id]: value,
        tipoContenedor: (id === centro && value === 'SRTI-DIRECTOS') ? 'D-Directos' : (id === centro && (value === 'p5' || value === 'stul')) ? '' : prev.tipoContenedor,
        almacen: (id === centro && value === 'SRTI-DIRECTOS') ? 88 : (id === centro && (value === 'p5' || value === 'stul')) ? '' : (id === tipoOrden && value === 'CI88 - Consumo Interno en el almacen 88') ? 88 : prev.almacen,
        pod: id==='pod' ? value : ((id === centro && value === 'SRTI-DIRECTOS') ? '' : prev.pod),
      }
    })
    if(id!=='bu') return;
    const buSeleccionada = String(value).trim();
    if(buSeleccionada){
      const {data: listaContactos = []} = await ClientesService.getcontactosall();
      const cMap = listaContactos.find(c => String(c.unidaddeNegocio || c.unidad_de_negocio || "").trim()===buSeleccionada)

      if (cMap) {
        setFormData(prev => ({...prev, responsable: cMap.gte_responsable_bu || cMap.gerenteBU || '', responsableprovs: ""}));
      } else {
        setFormData(prev => ({ ...prev, responsable: '', responsableprovs:""}));
      }
    } else {
      setFormData(prev => ({ ...prev, responsable: '', responsableprovs:""}));
    }
  }
  
  const handleCheckboxChange = (campo, valor) => {
    setFormData((prev) => ({ ...prev, [campo]: prev[campo] === valor ? '' : valor }));
  }

  const handleRadioChange=(valor)=>{
    setFormData((prev) => {
      const direccionActualAutorizaciones = Array.isArray(prev.autorizaciondireccion)? prev.autorizaciondireccion: [];
      const yaExiste = direccionActualAutorizaciones.includes(valor);
      const nuevaLista = yaExiste? 
      direccionActualAutorizaciones.filter((item) =>item!==valor) //quita si ya estaba marcado
      : [...direccionActualAutorizaciones, valor];                

      return {...prev,autorizaciondireccion: nuevaLista}
    });
  }

  const handleSelloChange = (selloNombre) => {
    const check = !formData.sellos[selloNombre];
    const selloEncontrado = listaSellos.find(s => {
      const codigo_sap = String(s.codigo_sap ||s.id|| '').trim();
      return codigo_sap === (String(selloNombre).replace(/\D/g, ''));
    });
    setFormData((prev) => ({...prev,
      sellos: {...(prev.sellos || {}),[selloNombre]: check }
      }));
      
      if (check && selloEncontrado){
      setToastState({show: true, titulo: `Sello ${selloEncontrado.codigo_sap}:`, comentario: selloEncontrado.texto_sello });
      setTimeout(()=>{
        setToastState((prev)=>({...prev, show:false}));
      }, "5000");
      }
  }

  const [tablas, setTablas] = useState([{etd: '', cantFilas:1, c_pag: '', descripcionCondPago: '', filas: [{ ...fila }]}]);
  const agregarTabla = () => {setTablas([...tablas, {etd: '', cantFilas:1,c_pag: '', descripcionCondPago: '',filas: [{ ...fila }] }]);};
  const eliminarTabla = () => { if (tablas.length === 1) return; setTablas(tablas.slice(0, -1)); };

  const agregarFila = (tablaIndex) => {
    const nuevasTablas = [...tablas];
    const cantidad=parseInt(nuevasTablas[tablaIndex].cantFilas,10) || 0;
    for(let i=0; i<cantidad; i++){
      nuevasTablas[tablaIndex].filas.push({ ...fila });
    }
    setTablas(nuevasTablas);
  }

  const eliminarFila=(tablaIndex) => {
    const nuevasTablas=[...tablas];
    const cantidad=parseInt(nuevasTablas[tablaIndex].cantFilas,10) || 0;
    const filasActuales=nuevasTablas[tablaIndex].filas.length;
    if (filasActuales <= 1) return;
    if (nuevasTablas[tablaIndex].filas.length === 1) return;
    const nuevasFilas=filasActuales-cantidad;
    nuevasTablas[tablaIndex].filas = nuevasTablas[tablaIndex].filas.slice(0, nuevasFilas < 1 ? 1 : nuevasFilas);
    setTablas(nuevasTablas);
  }

  const handleCantidadFilas = (tablaIndex, valor) => {
    const nuevasTablas =[...tablas];
    nuevasTablas[tablaIndex].cantFilas =valor;
    setTablas(nuevasTablas);
  }

  const obtenerPrecioAutomatico = (codigoMaterial) => {
    if (!codigoMaterial) return null;
    const proveedorActual = String(formData.noSap || '').trim();
    const encontrado = listaPrecios.find(p => 
      Number(p.material || 0) === Number(codigoMaterial) && 
      Number(p.proveedor || p.noProveedor || 0) === Number(proveedorActual)
    );
    return encontrado ? (encontrado.precio || encontrado.Precio || 0) : null;
  }

  const cambioPrecioManual = () => {
    const nomanual = !precioManual;
    setPrecioManual(nomanual);

    if(!nomanual){
      const proveedorActual = String(formData.noSap || '').trim();
      setTablas(prevTablas =>
        prevTablas.map(tabla => ({...tabla, filas: tabla.filas.map(f => {
          if (!f.codigo) return f;
          const precioVal = obtenerPrecioAutomatico(f.codigo);
          if(precioVal!==null){
            const cant = parseFloat(f.cantidad) || 0;
            return {...f,
              precioUnitarioFabrica: precioVal,
              montoTotalFabrica: (cant * parseFloat(precioVal)).toLocaleString('en-US',{minimumFractionDigits:4, maximumFractionDigits:4})
            }
          }
          return f;
          })
        }))
      )
    }
  }

  const handleFilaChange = (tablaIndex, filaIndex, campo, valor) => {
    const nuevasTablas = tablas.map((tabla, tIdx) => { if (tIdx !== tablaIndex) return tabla;
      return {
        ...tabla,
        filas: tabla.filas.map((fila, fIdx) => {
          if (fIdx !== filaIndex) return fila;
          return { ...fila, [campo]: valor };
        })
      }
    });
    const cod=String(nuevasTablas[tablaIndex].filas[filaIndex]['codigo'] || '');
    if (campo === 'codigo') {
      if (valor.trim() === '') {
        nuevasTablas[tablaIndex].filas[filaIndex]['clave'] = '';
        nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioFabrica'] = '';
        nuevasTablas[tablaIndex].filas[filaIndex]['montoTotalFabrica'] = '';
        nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioMontoTotal'] = '';
        nuevasTablas[tablaIndex].filas[filaIndex]['montoTotal'] = '';
      } else {
        const codigoIngresado = Number(valor);
        if (!isNaN(codigoIngresado)) {
          const codigoTabla = listaCodigos.find(c => Number(c.Codigo || c.codigo || 0) === codigoIngresado);
          nuevasTablas[tablaIndex].filas[filaIndex]['clave'] = codigoTabla ? (codigoTabla.clave || codigoTabla.Clave || '') : '';
          if (!precioManual) {
            const precioVal = obtenerPrecioAutomatico(valor);
            if(precioVal!==null){
              nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioFabrica'] = precioVal;
              nuevasTablas[tablaIndex].filas[filaIndex]['montoTotalFabrica'] = ((parseFloat(nuevasTablas[tablaIndex].filas[filaIndex].cantidad) || 0) * precioVal).toLocaleString('en-US',{minimumFractionDigits:4, maximumFractionDigits:4});
            } else {
              nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioFabrica'] = '';
              nuevasTablas[tablaIndex].filas[filaIndex]['montoTotalFabrica'] = '';
            }
          }
          if (esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0) {
            nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioMontoTotal']= Number(mapaPrecios[cod]).toFixed(4);
          }
        }
      }
    }

    if(campo==='cantidad' || campo==='precioUnitarioFabrica' || campo === 'precioUnitarioMontoTotal'){
      const filaActual = nuevasTablas[tablaIndex].filas[filaIndex];

      const cantidadLimpia = String(filaActual.cantidad || '').replace(/,/g, '').trim(); 
      const cant = parseFloat(cantidadLimpia) || 0;
      
      const precioFab = parseFloat(filaActual.precioUnitarioFabrica) || 0;
      if (cant === 0 && precioFab === 0) {
        nuevasTablas[tablaIndex].filas[filaIndex]['montoTotalFabrica'] = '';
      } else {
        nuevasTablas[tablaIndex].filas[filaIndex]['montoTotalFabrica'] = (cant * precioFab).toLocaleString('en-US',{minimumFractionDigits:4, maximumFractionDigits:4});
      }
      if (esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0) {
        nuevasTablas[tablaIndex].filas[filaIndex]['precioUnitarioMontoTotal'] = Number(mapaPrecios[cod]).toFixed(4);
      }
      const priceMontoUnitario = parseFloat(filaActual.precioUnitarioMontoTotal) || 0;
      nuevasTablas[tablaIndex].filas[filaIndex]['montoTotal']= (cant === 0 && priceMontoUnitario === 0) ? '' : (cant * priceMontoUnitario).toFixed(4);
    }
    setTablas(nuevasTablas);
  };

  const calcularTotalesTabla = (filas) => {
    let totalMontoFabrica = 0;
    let totalMonto = 0;
    filas.forEach(f => {
      const totalLimpio= String(f.montoTotalFabrica || "").replace(/,/g,"").trim();
      const totalFabrica = parseFloat(totalLimpio) || 0;
      
      const cod = String(f.codigo || '').trim();
      const priceCalc = esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0
        ? Number(mapaPrecios[cod]).toFixed(4) : (f.precioUnitarioMontoTotal || '');
      const cantidadLimpia = String(f.cantidad || '').replace(/,/g, '').trim(); // quita comas
      const cantidadNum = parseFloat(cantidadLimpia) || 0;
      const priceNum = parseFloat(priceCalc) || 0;
      const montoTotalCalcu = ((esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0) && cantidadNum > 0) ? (cantidadNum * priceNum).toFixed(4) : (f.montoTotal || '');

      const totalMont=parseFloat(montoTotalCalcu) || 0;
      totalMontoFabrica += totalFabrica;
      totalMonto += totalMont;
    });
    return {totalMontoFabrica, totalMonto};
  };

  const handleEtd = (tablaIndex, valor) => {
    const nuevasTablas = [...tablas];
    const hoy =new Date().toISOString().split('T')[0];
    const fecha= new Date();
    fecha.setDate(fecha.getDate() + 15);
    const hoy15dias = fecha.toISOString().split('T')[0];
    nuevasTablas[tablaIndex].etd = valor;
    if(valor>=hoy && valor<= hoy15dias){
      alert("Fecha ETD muy próxima");
    }
    setTablas(nuevasTablas);
  };

  const datosTabla=()=>{
    const lsitaCodigosObtenidos = {};
    const proveedorActual = String(formData.noSap || '').trim();
    const monedaActual = (formData.moneda || 'USD').toUpperCase();
    const tasaMonedaAMxn = cambios[monedaActual] || 1;
    const tasaMxnAUsd = cambios.USD || 17.3213;

    tablas.forEach(tabla=>{
      tabla.filas.forEach(f=>{
        const cod = String(f.codigo || '').trim();
        if (cod === '') return;

        if(!lsitaCodigosObtenidos[cod]){
          const arancelEncontrado = arancel.find(a => {
            return Number(String(a.material || '').trim()) === Number(cod) && Number(String(a.proveedor || '').trim()) === Number(proveedorActual);
          });
          const porcentajeArancel = arancelEncontrado ? (parseFloat(arancelEncontrado.porcentaje) || 0) : "";
          const fobOriginal = parseFloat(f.precioUnitarioFabrica) || 0;
          const fobMxn = fobOriginal * tasaMonedaAMxn;
          const fobUsd = monedaActual === 'USD' ? fobOriginal : (fobMxn / tasaMxnAUsd);
          const esMXN=monedaActual==="MXN";
          const priceUsd = esMXN ? "":(fobUsd * (porcentajeArancel + 1));
          const base100Usd = esMXN ? "":(priceUsd * 100);
          const porcentajePct = esMXN ? "":(porcentajeArancel * 100);
          
          lsitaCodigosObtenidos[cod]={
            codigo: cod,
            clave: f.clave,
            fobOriginal: fobOriginal,
            fobMxn: fobMxn,
            fob: fobUsd, 
            price: priceUsd,
            base100: base100Usd,
            porcentaje: porcentajePct,
            variacion: porcentajePct
          }
        }
      })
    })
    return Object.values(lsitaCodigosObtenidos)
  }
  const datosUnicos=datosTabla();
  const esParcelmobi = String(formData.razonSocial || '').trim().toLowerCase().includes('parcelmobi');
  const mapaPrecios = esParcelmobi ? datosUnicos.reduce((acc, item) => {
    acc[item.codigo] = item.price;
    return acc;
  }, {}): {};

  const descargarPDF = () => {
    if(!validaDatosDescarga()) return; 
    const elemento = pdf.current;
    const tablaParcel = elemento.querySelector('.tabla-parcel');
    const elementosOcultar = elemento.querySelectorAll('.no-pdf');
    elementosOcultar.forEach(o => {
      o.style.setProperty('display', 'none', 'important');
    });
    if((!verTabla && formData.razonSocial==="Parcelmobi") && tablaParcel){
      tablaParcel.style.display="block";
    }
    const reemplazosTextarea = [];
    elemento.querySelectorAll('textarea').forEach((ta) => {
    const div = document.createElement('div');
    div.className = ta.className;
    div.style.cssText = window.getComputedStyle(ta).cssText;
    
    div.innerText = ta.value || '';
    div.style.whiteSpace = 'pre-wrap'; //mantiene saltos de lnea
    div.style.wordBreak = 'break-word';
    div.style.overflow = 'hidden';
    div.style.minHeight = ta.style.height || `${ta.offsetHeight}px`;
    ta.parentNode.insertBefore(div, ta);
    ta.style.display = 'none';
    reemplazosTextarea.push({ textarea: ta, divTemporal: div });
  });
    const opciones = {
      margin:       [5, 5, 5, 5], //[superior, izquierdo, inferior, derecho]
      filename:     `${(formData.tipoOrden).split("-")[0]}_${formData.noSap}_${formData.nombreProveedor}_${formData.folio}.pdf`,
      image:        {type: 'jpeg', quality: 0.99 },
      html2canvas:  { scale: 2, useCORS: true, logging: false, letterRendering: true },
      jsPDF:        { unit: 'mm', format: 'letter', orientation: 'landscape', compress: true},
      pagebreak: {mode: ["avoid-all"]} //, before:[".tabla-parcel"]
    };
    html2pdf().from(elemento).set(opciones).save().then(()=>{
      reemplazosTextarea.forEach(({ textarea, divTemporal }) => {
        textarea.style.display = '';
        if (divTemporal.parentNode) {
          divTemporal.parentNode.removeChild(divTemporal);
        }
      });
      if((!verTabla && formData.razonSocial==="Parcelmobi") && tablaParcel){
        tablaParcel.style.display='none';
      }
      elementosOcultar.forEach(o => {
      o.style.display = ''; 
    });
    });
  };

  const guardarDatos = () => {
    setLoading(true)

    const datos={
      id:formData.id,
      folio: formData.folio,
      bu: formData.bu,
      fecha: formData.fecha,
      noProvSap: formData.noSap,
      nombreprov: formData.nombreProveedor,
      claveProv: formData.claveProveedor,
      buprovalternos: formData.buprovalternos,
      fabrica: formData.noFabrica,
      nombrefabrica: formData.nombreFabrica,
      spec: anexoSpec? JSON.stringify(filasSpec): formData.spec,
      razonSocial: formData.razonSocial,
      tipoOrden: formData.tipoOrden,      
      tipoContenedor: formData.tipoContenedor,
      pod: formData.pod,
      almacen: formData.almacen,  
      responsable: formData.responsable,
      responsableprovs:formData.responsableprovs,       
      centro: formData.centro,         
      requiereNom: formData.requiereNom,
      sellos: JSON.stringify(formData.sellos || {}),
      autorizaciondireccion: JSON.stringify(formData.autorizaciondireccion || []),
      contenidoTablas: JSON.stringify(tablas) 
    };
    ClientesService.postRegistroTrial(datos).then((response) => {
      const registroCreado = response.data;
      console.log(response.data)
      alert(`Registro guardado \nFolio: ${registroCreado.folio}`);
      window.history.back()
      setFormData({
        bu: '', responsable: '', fecha: new Date().toLocaleDateString('es-MX'),
        nombreProveedor:'', claveProveedor: '', terminoPago: '', moneda: '',
        noFabrica: '', nombreFabrica: '', spec: '', razonSocial: '',
        tipoOrden: '', tipoContenedor: '', pod:'', buprovalternos:'',
        almacen: '', puertoEmbarque: '', centro: '', sellos: {}, claveProveedorCruce: '', terminoPagoCruce: '', c_pag: '',
        descripcionCondPago: '', autorizaciondireccion:[]
      });
      setTablas([{etd: '', cantFilas:1, c_pag: '', descripcionCondPago: '', filas: [{ ...fila }]}]);
      setAnexoSpec(false)
      setFilasSpec([{codigoSpec:"", descripcionSpec:""}]);
        consultarRegistros(); 
        setLoading(false)
      }).catch((error) => {
        setLoading(false)
        console.error("Error: ", error);
      }); 
    };

    const consultarRegistros = () => {
      ClientesService.getTrialAll().then((response)=>{
        setRegistrosGuardados(response.data);
      }).catch((error) => {
        console.error("Error: ", error);
      });
    };

    useEffect(() => {
      consultarRegistros();
    }, []);

    const buscarPorFolio = (folio=null)=>{
      const folioABuscar = folio || folioBusqueda;
      if (!folioABuscar.trim()) return;
        ClientesService.getTrialporFolio(folioABuscar).then((response) => {
          if(response.data){
          const registro = response.data;
          let sellosRecuperados = {};
          if(registro.sellos){
            try {
              sellosRecuperados=typeof registro.sellos === 'string' ? JSON.parse(registro.sellos) : registro.sellos;
            }catch(e){
              console.error("Error:", e);
              sellosRecuperados = {};
            }
          }
          let autorizacionesRecuperadas=[]
          if(registro.autorizaciondireccion){
            try{
              autorizacionesRecuperadas=typeof registro.autorizaciondireccion==='string'? JSON.parse(registro.autorizaciondireccion): registro.autorizaciondireccion
            }catch(e){
              console.error("Error:", e);
              autorizacionesRecuperadas =[];
            }
          }
          if(registro.contenidoTablas){
            setTablas(typeof registro.contenidoTablas === 'string' ? JSON.parse(registro.contenidoTablas) : registro.contenidoTablas);
          }else{
            setTablas([{etd: '', cantFilas:1, c_pag:'', descripcionCondPago:'', filas: [{ codigo: '', clave: '', cantidad: '', diasInventario: '', precioUnitarioFabrica: '', precioUnitarioMontoTotal: '', montoTotalFabrica:'', montoTotal:'', almacenM:''}]}]);
          }
          if (registro.claveProv==="ANEXO") {
            terminosPagoAnexo();
          }
          if(registro.spec && registro.spec.trim().startsWith('[')){
              const spectab=JSON.parse(registro.spec);
              setAnexoSpec(true);
              setFilasSpec(spectab.length>0? spectab:[{codigoSpec:"",descripcionSpec:''}]);
          }else{
            setAnexoSpec(false);
            setFilasSpec([{codigoSpec:"", descripcionSpec:""}]);
          }
          const pFabrica = (registro.noProvSap && registro.fabrica) ? ClientesService.getNombreFabrica(registro.noProvSap, registro.fabrica).then(res => res.data || "N/A"): Promise.resolve('');
          //if (registro.noProvSap && registro.fabrica) {
          const pResponsable = (registro.bu === "Proveedores alternos")? Promise.resolve(registro.responsableprovs || registro.responsable || ''):(registro.bu)? ClientesService.getcontactosall().then((res) => {
            const lista = res.data || [];
            const contacto = lista.find(c => String(c.unidaddeNegocio || c.unidad_de_negocio || "").trim() === String(registro.bu).trim());
            return contacto ? (contacto.gte_responsable_bu || contacto.gerenteBU || '') : '';
          }): Promise.resolve('');
          Promise.all([pFabrica, pResponsable]).then(([nombreFabricaR, responsableR]) => {
          actualizarForm(registro, sellosRecuperados, autorizacionesRecuperadas, nombreFabricaR, responsableR);
        }).catch((err) => {
          console.error("Error:", err);
          actualizarForm(registro, sellosRecuperados, autorizacionesRecuperadas, '', '');
        });
      }//
  }).catch((error) => {
    console.error("Error:", error);
    alert(`Folio "${folioABuscar}" no encontrado`);
  });
}

  const actualizarForm = (registro, sellosRecuperados, autorizacionesRecuperadas,nombreFabB, responsableB) => {
    setFormData({
      id: registro.id,folio: registro.folio, bu: registro.bu, fecha: registro.fecha,
      noSap: registro.noProvSap,noFabrica: registro.fabrica,nombreFabrica: registro.nombrefabrica || nombreFabB, spec: registro.spec,
      razonSocial: registro.razonSocial,tipoOrden: registro.tipoOrden,tipoContenedor: registro.tipoContenedor,
      pod:registro.pod, buprovalternos: registro.buprovalternos, responsableprovs: registro.responsableprovs, almacen: registro.almacen, puertoEmbarque: '', centro: registro.centro,
      requiereNom: registro.requiereNom, sellos: sellosRecuperados, nombreProveedor: '', 
      claveProveedor: registro.claveProv || '', responsable: responsableB, terminoPago: registro.terminoPago, 
      moneda: '', c_pag: registro.c_pag || '', descripcionCondPago: registro.descripcionCondPago || '',
      autorizaciondireccion: Array.isArray(autorizacionesRecuperadas)?autorizacionesRecuperadas:[],
    });
    setFolioBusqueda("");
  };

    const handleClaveOTerminoChange = (campo, valor) => {
      setFormData(prev => {
        let nuevoEstado = {...prev, [campo]: valor}
        if (valor==='ANEXO') {
          nuevoEstado.claveProveedor = 'ANEXO';
          nuevoEstado.terminoPago = 'ANEXO';
          if (listaCPag.length === 0) {
          terminosPagoAnexo();
        }
      }
      if(valor!=='ANEXO'){
        nuevoEstado.claveProveedor= formData.claveProveedorCruce;
        nuevoEstado.terminoPago=formData.terminoPagoCruce;
      }
        return nuevoEstado;
      });
    }

    const terminosPagoAnexo = () => {
      ClientesService.getproveedoresall().then((response) => {
        const proveedores = response.data || [];
        const cPagUnicos = new Set();
        const listaTemporal = [];
        const mapaTemporal = {};

        proveedores.forEach((prov) => {
          if (prov.c_pag && prov.c_pag.trim()!== "") {
            const codigo = prov.c_pag.trim();
            const desc = prov.terminos_de_pago||"sin descr";

            if (!cPagUnicos.has(codigo)) {
              cPagUnicos.add(codigo);
              listaTemporal.push({ c_pag: codigo, descripcion: desc });
            } mapaTemporal[codigo] = desc;
          }
        });
        setListaCPag(listaTemporal);
        setDescripciones(mapaTemporal);
      }).catch((error) => {
        console.error("Error:", error);
      });
  };

  const handleCPagChange = (tablaIndex, cPagSeleccionado) => {
    const nuevasTablas = tablas.map((tabla, tIdx) => {
      if (tIdx !== tablaIndex) return tabla;
      return {...tabla, c_pag: cPagSeleccionado, descripcionCondPago: (descripciones[cPagSeleccionado] || '')}
    })
  setTablas(nuevasTablas);
  }

  const handlePegadoCodigos = (tIdx, fIdx, campo,e) => {
    e.preventDefault();
    const lineas = e.clipboardData.getData('text').split(/\r?\n/).map(l => l.trim()).filter(l => l !== '');

    if (lineas.length === 0) return;
    const nuevasTablas = structuredClone(tablas);
    const tablaActual = nuevasTablas[tIdx];

    lineas.forEach((valor, i) => {
      const indexf = fIdx + i;
      if (!tablaActual.filas[indexf]){
        tablaActual.filas[indexf] = {codigo: '', clave: '', cantidad: '', diasInventario: '', 
          precioUnitarioFabrica: '', precioUnitarioMontoTotal: '', montoTotalFabrica: '', montoTotal: '', almacenM: '' 
        };
      }
      const fila = tablaActual.filas[indexf];
      fila[campo] = valor;
      if (campo === 'codigo' && valor) {
        const numCodigo = Number(valor);
        const coincidenciaCodigo = listaCodigos.find(c => Number(c.Codigo || c.codigo || 0) === numCodigo)
        fila.clave = coincidenciaCodigo? (coincidenciaCodigo.clave || coincidenciaCodigo.Clave || '') : "";

        if (!precioManual) {
          fila.precioUnitarioFabrica = obtenerPrecioAutomatico(valor) ?? '';
        }
        if (esParcelmobi && mapaPrecios[valor] > 0) {
          fila.precioUnitarioMontoTotal = Number(mapaPrecios[valor]).toFixed(4);
        }
      }
      //calcular montos 
      const cant = parseFloat(fila.cantidad) || 0;
      const precioFab = parseFloat(fila.precioUnitarioFabrica) || 0;
      const priceMontoUnitario = parseFloat(fila.precioUnitarioMontoTotal) || 0;

      fila.montoTotalFabrica = (cant === 0 && precioFab === 0) ? '' : (cant * precioFab).toFixed(4);
      fila.montoTotal = (cant === 0 && priceMontoUnitario === 0) ? '' : (cant * priceMontoUnitario).toFixed(4);
    });
    setTablas(nuevasTablas);
  }
  const hoy = new Date().toISOString().split('T')[0];

  const moverEntreTabla=(e, tIdx, fIdx, campo) => {
    if (e.key==="Enter" || e.key==="ArrowDown"){ //enter y flecha abao
      e.preventDefault();
      if((fIdx + 1) < (tablas[tIdx]?.filas?.length || 0)){
        const siguientef=`input-${tIdx}-${(fIdx + 1)}-${campo}`;
        celdaTabla.current[siguientef]?.focus();
      }
    }else if(e.key==="ArrowUp"){
      e.preventDefault();
      if(fIdx>0) {
        const filaAnterior = `input-${tIdx}-${fIdx - 1}-${campo}`;
        celdaTabla.current[filaAnterior]?.focus();
      }
    }
  }

  const handleKeyPress = (event) => {
    if(event.key === 'Enter'){
      event.preventDefault();
      buscarPorFolio();
    }
  }

  const validaDatosDescarga=()=>{
    const obligatorios=[ "bu","responsable", "fecha","noSap", "nombreProveedor","claveProveedor", "spec","requiereNom",
      "noFabrica","nombreFabrica","razonSocial","tipoOrden","tipoContenedor","almacen","centro",];
    
    if(formData.bu==="Proveedores alternos"){
      obligatorios.push("responsableprovs");
    }
    if(formData.centro==="SRTI-DIRECTOS"){
      obligatorios.push("pod");
    }
    const faltan=obligatorios.filter((key)=>!String(formData[key] ?? "").trim()); //?? valr de derecha si nulo o undefined
    if(faltan.length>0){
      alert(`Faltan campos por llenar:\n* ${faltan.join(", ")}`);
      return;
    }
    const tieneAlMenosUnCodigo = tablas.every(tabla => 
      tabla.filas.some(fila => {
        const codigo = String(fila.codigo || '').trim();
        const clave = String(fila.clave || '').trim();
        
        return codigo !== '' && clave !== '';
      })
    )
    return tieneAlMenosUnCodigo;
  }

  const ExcelParcelmobiTrial=async()=>{
    const wb= new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Datos");

    const monedaAct= (formData.moneda || "USD").toUpperCase();
    ws.getCell("A1").value="No. SAP:";
    ws.getCell("A1").font={bold:true};
    ws.getCell("B1").value=formData.noSap || "------";

    ws.getCell("A2").value="Supplier:";
    ws.getCell("A2").font={bold:true};
    ws.getCell("B2").value=formData.nombreProveedor || "-----------";
    ws.addRow([])
    const encabezados = ["Código", "Clave"];
    if(monedaAct!=="USD"){
      const tcMoneda=(cambios[monedaAct]||0).toFixed(4)
      const tcUSD= (cambios["USD"] || 0).toFixed(4)
      encabezados.push(`Fob Price ${monedaAct}`,`$${tcMoneda} (${monedaAct} a MXN) %`,`$${tcUSD} (MXN a USD) Fob Price USD`)
    }else{
      encabezados.push("Fob Price USD");
    }
    encabezados.push("%", "Price", "Base 100", "% Variación");
    const headers= ws.addRow(encabezados)
    headers.eachCell((celda) => {
      celda.font={bold: true, size: 11};
      celda.alignment={vertical:"middle", horizontal:"center", wrapText: true};
    });
    datosUnicos.forEach((item)=>{
      const valorFila=[item.codigo, item.clave]
      if(monedaAct!=="USD"){
        valorFila.push(item.fobOriginal||0, item.fobMxn || 0, item.fob || 0)
      }else{
        valorFila.push((item.fob || 0));
      }
      valorFila.push(item.porcentaje !== "" ? (Number(item.porcentaje) || 0) / 100 : "",
      item.price !== "" ? Number(item.price) || 0 : "", item.base100 !== "" ? Number(item.base100) || 0 : "",
      item.variacion !== "" ? (Number(item.variacion) || 0) / 100 : "");
      const row= ws.addRow(valorFila)
      row.eachCell((celda, numeroColumna)=>{
        celda.alignment={vertical:"middle", horizontal:"center"}
        const columnasIdx = (monedaAct!=="USD")?6:4;
        if (numeroColumna>=3 && numeroColumna<columnasIdx) {
          celda.numFmt="$#,##0.0000"; //$ simbolos moneda, #,##0 separador de miles con coma y al menos un digito entero, .0000 4 decimales 
        }if((numeroColumna-columnasIdx)===1){// proce
          celda.numFmt = "$#,##0.0000";
        }if((numeroColumna-columnasIdx)===2){// base 100
          celda.numFmt = "0.00"
        }
      })
    })
    const buffer = await wb.xlsx.writeBuffer();
    const nombreArchivo = `Parcelmobi_${formData.noSap || "Rep"}_${formData.folio || ""}.xlsx`;
    saveAs(new Blob([buffer]), nombreArchivo);
  };

  if (loading) return (
    <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', padding: '30px', borderRadius: '12px', boxShadow: '0 0 15px rgba(0,0,0,0.2)', zIndex: 9999 }}>
      <CircularProgress />
      <p style={{ marginTop: '12px', fontWeight: 'bold' }}>Actualizando...</p>
    </div>
  )

  if(siguiente) return(
    <div className="container my-2 p-4 border bg-white" style={{fontSize:'14px'}}>
      <div className="text-start mb-2">
        <h3 className="fw-bold">Autorizaciones requeridas</h3>
      </div><br></br>
      <div>
        <h5>1. Autorizaciones de Dirección/BU</h5>
        <label className='text-muted'>Selecciona todos los responsables de quienes se requiere autorización.</label>    
      </div>
       {[
        {id:'autorizaciondireccionSr', label:'Director Sr.'},
        {id:'autorizaciondireccionJr', label:'Director Jr.'},
        {id:'autorizaciondireccionBU', label:'Gerente de BU'},
        ].map((opcion) => (
          <div className="form-check m-0" key={opcion.id}>
            <input className="form-check-input" type="checkbox" id={opcion.id}
              checked={(formData.autorizaciondireccion || []).includes(opcion.label)}
              onChange={() => handleRadioChange(opcion.label)}/>
            <label className="form-check-label" htmlFor={opcion.id}>{opcion.label}</label>
          </div>
        ))}
      <br></br>
      {(formData.autorizaciondireccion)&&(
      <h5 className='fw-bold'>Evidencias por responsable</h5>
      )}
      {(formData.autorizaciondireccion || []).map((res)=>(
        <div className='container my-2 p-4 border rounded bg-white' key={res}>
          <label className='fw-bold'>{res}</label>
          <div><br></br>
          <button className='btn btn-dark fw-bold w-100 rounded px-5'>Adjuntar Captura</button></div>
        </div>
      ))}
      <h5 className='fw-bold'>Avance de esta autorización</h5>
      
      {/* ---------------------------------2*/}
      <br></br><br></br>
      <div>
        <h5>2. Gerente de confirmación</h5>
        <label className='text-muted'>Sin evidencia</label>    
      </div>
      <br></br>
      <h5 className='fw-bold'>Evidencia</h5>
      <div className='container my-2 p-4 border rounded bg-white'>
        <button className='btn btn-dark fw-bold w-100 rounded px-5'>Adjuntar Captura</button>
      </div>
      {/*<h5 className='fw-bold'>Avance de esta autorización</h5>*/}
      {/* ----------------------------------------3*/}
      <br></br><br></br>
      <div>
        <h5>3. Gerente de colocación</h5>
        <label className='text-muted'>Sin evidencia</label>
      </div>
      <br></br><h5 className='fw-bold'>Evidencia</h5>
      <div className='container my-2 p-4 border rounded bg-white'>
        <button className='btn btn-dark fw-bold w-100 rounded px-5'>Adjuntar Captura</button>
      </div>
      {/* ---------------------------------------------4*/}
      <br></br><br></br>
      <div>
        <h5>4. Gerente de calidad</h5>
        <label className='text-muted'>Sin evidencia</label>
      </div>
      <br></br><h5 className='fw-bold'>Evidencia</h5>
      <div className='container my-2 p-4 border rounded bg-white'>
        <button className='btn btn-dark fw-bold w-100 rounded px-5'>Adjuntar Captura</button>
      </div>

      <br></br><br></br>
      <div>
        <h5>5. Coordinador de planeación de frecuencias</h5>
        <label className='text-muted'>Sin evidencia</label>
      </div>
      <br></br><h5 className='fw-bold'>Evidencia</h5>
      <div className='container my-2 p-4 border rounded bg-white'>
        <button className='btn btn-dark fw-bold w-100 rounded px-5'>Adjuntar Captura</button>
      </div>

      <div className='d-flex justify-content-center gap-3 mb-3 mt-3 my-3'>
        <button className='btn btn-danger btn-sm fw-bold px-3' onClick={()=>setSiguiente(false)}>Atras</button>
        <button className="btn btn-dark btn-sm fw-bold px-3" onClick={descargarPDF}>Descargar PDF</button>
        <button className="btn btn-success btn-sm fw-bold px-3" onClick={guardarDatos}>Guardar</button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="row align-items-center g-3 me-1 my-2">
        <div className="col-md-12">
          <div className="d-flex flex-wrap gap-2 justify-content-end align-items-center">
            <div className="input-group input-group-sm" style={{ maxWidth: '200px' }}>
              <span className="input-group-text bg-white border-secondary-subtle fw-bold text-muted small">Folio:</span>
              <input type="text" id="folioBusqueda" list="opcionesFolios" className="form-control text-center border-secondary-subtle fw-bold text-uppercase" value={folioBusqueda} onChange={(e) => setFolioBusqueda(e.target.value)} onKeyDown={handleKeyPress} autoComplete="off"/>
            </div>
            <datalist id="opcionesFolios">
              {registrosGuardados && registrosGuardados.length > 0 && (
                registrosGuardados.map((registro, index) => (
                  <option key={registro.id || index} value={registro.folio} />
                ))
              )}
            </datalist>
            <button className="btn btn-primary btn-sm fw-bold px-4" onClick={()=> buscarPorFolio()}>Buscar</button>
          </div>
        </div>
      </div>
      <div ref={pdf} className="container my-2 p-4 border bg-white" style={{ fontSize: '14px' }}>
        <div className="text-center mb-2">
          <h4 className="fw-bold" style={{ color: '#F29111' }}>
            CONTROL Y AUTORIZACIÓN PARA CREACIÓN DE ÓRDENES DE COMPRA EN SAP / TRIAL ORDER
          </h4>
        </div>
        <div className="p-3">
  <div className="d-flex justify-content-end mb-2">
    <div className="d-flex align-items-center">
      <label htmlFor="folio" className="fw-bold mb-0 me-2 text-nowrap">Folio:</label>
      <input type="text" id="folio" className="form-control form-control-sm border-0 border-bottom rounded-0 bg-transparent text-center fw-bold text-danger" value={formData.folio} readOnly />
    </div>
  </div>
  <div className="row g-3 align-items-center">
    <div className="col-md-3">
      <div className="d-flex align-items-center">
        <label htmlFor="bu" className="fw-bold mb-0 me-2 text-nowrap">BU:</label>
        <select id="bu" className="form-select form-select-sm border-0 border-bottom rounded-0 bg-transparent text-center" value={formData.bu} onChange={handleChange}>
          <option value="">Seleccionar</option>
          {formData.bu && !BUs.includes(formData.bu) && <option value={formData.bu}>{formData.bu}</option>}
          {BUs.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
    </div>
    {formData.bu==="Proveedores alternos"&&(
        <div className="col-md-auto">
          <div className="d-flex align-items-center">
            <label htmlFor="buprovalternos" className="fw-bold mb-0 me-2 text-nowrap">BU Prov. Alternos:</label>
            <select id="buprovalternos" className="form-select form-select-sm border-0 border-bottom rounded-0 bg-transparent text-center w-auto" value={formData.buprovalternos || ""} onChange={handleChange}>
              <option value="">Seleccionar</option>
              {BUs.filter((item) => item!=="Proveedores alternos").map((item)=>( <option key={item} value={item}>{item}</option>))}
            </select>
          </div>
        </div>
    )}
    <div className="col-md-auto">
      <div className="d-flex align-items-center">
        <label htmlFor="responsable" className="fw-bold mb-0 me-2 text-nowrap">Responsable:</label>
        {formData.bu==="Proveedores alternos"?(<>
          <select id="responsableprovs" className='form-select form-select-sm border-0 border-bottom rounded-0 bg-transparent text-center w-auto' value={formData.responsableprovs || ""} onChange={handleChange}>
            <option value="">Seleccionar</option>
              {responsableProvsAlternos.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </>):(
          <input type="text" id="responsable" className="form-control form-control-sm border-0 border-bottom rounded-0 bg-transparent text-center" value={formData.responsable} readOnly />
        )}
      </div>
    </div>
    <div className="col-md-3">
      <div className="d-flex align-items-center">
        <label htmlFor="fecha" className="fw-bold mb-0 me-2 text-nowrap">Fecha:</label>
        <input type="text" id="fecha" className="form-control form-control-sm border-1 bg-transparent text-center" value={formData.fecha} readOnly />
      </div>
    </div>
  </div>
</div>
        <div className="rounded mb-3 p-3">
          <div className="row g-2 align-items-end">
            <div className="col-auto py-1 fw-bold text-nowrap">Proveedor</div>
            <div className="col-md-1">
              <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>No. SAP</label>
              <input type="text" id="noSap" className="form-control form-control-sm text-center" value={formData.noSap || ''} onChange={handleChange} />
            </div>
            <div className="col-md-3">
              <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Nombre Proveedor</label>
              <textarea id="nombreProveedor" className="form-control form-control-sm text-center" rows="1" style={{ resize: 'none',  height:(formData.nombreProveedor).length > 50 ? '60px' : '31px'} }  value={formData.nombreProveedor} onChange={handleChange} />
            </div>
            <div className='col-auto'>
              <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Clave</label>
              <select id="claveProveedor" className="form-select form-select-sm text-center w-auto" 
                value={formData.claveProveedor} onChange={(e) => handleClaveOTerminoChange('claveProveedor', e.target.value)}> 
                {formData.claveProveedorCruce && formData.claveProveedorCruce !== 'ANEXO' && (
                  <option value={formData.claveProveedorCruce}>{formData.claveProveedorCruce}</option>
                )}
                <option value="ANEXO">ANEXO</option>
              </select>
            </div>
            <div className='col-auto'>
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Término de Pago</label>
                <select id="terminoPago" className="form-select form-select-sm text-center" style={{width: formData.terminoPago === 'ANEXO' ? '95px' : `calc(${(formData.terminoPago || '').length}ch + 58px)`}} 
                  value={formData.terminoPago} onChange={(e) => handleClaveOTerminoChange('terminoPago', e.target.value)}>
                  {formData.terminoPagoCruce && formData.terminoPagoCruce !== 'ANEXO' && (
                    <option value={formData.terminoPagoCruce}>{formData.terminoPagoCruce}</option>
                  )}
                  <option value="ANEXO">ANEXO</option>
                </select>
              </div>
              {/* <div className='col-auto'>
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Spec <label style={{fontWeight:"bold", color:"#ff4949"}}> *</label></label>
                <textarea id="spec" className="form-control form-control-sm required text-center w-100" value={formData.spec || ''} onChange={handleChange} style={{resize:"none", height: (formData.spec || '').length > 17 ? '60px' : '31px'}}/>
              </div> */}
              <div className="col-auto">
                <div className="d-flex justify-content-between align-items-center">
                  <label className="text-muted m-0" style={{fontSize: '13px'}}>Spec</label>
                    <div className="form-check m-0">
                      <input className="form-check-input" type="checkbox" id="checkAnexoSpec" checked={anexoSpec}
                        onChange={(e)=>{
                          setAnexoSpec(e.target.checked);
                          if(e.target.checked){
                            setFormData(prev=>({...prev, spec:"ANEXO"}));
                          }else{
                            setFormData(prev=>({...prev, spec:""}));
                            setFilasSpec([{codigoSpec:"", descripcionSpec:""}]);
                          }
                        }}
                      />
                    <label className="form-check-label text-muted" htmlFor="checkAnexoSpec" style={{fontSize: '12px'}}>Anexo</label>
                  </div>
                </div>
                <textarea id="spec" className="form-control form-control-sm required text-center w-100" value={anexoSpec ? 'ANEXO' : (formData.spec || '')} onChange={handleChange} readOnly={anexoSpec}
                  style={{resize:"none",height: !anexoSpec && (formData.spec || '').length > 17 ? '60px' : '31px', backgroundColor: anexoSpec ? '#e9ecef' : ''}}/>
                </div>
              </div>
            </div>

        <div className="mb-4">
          <div className="row g-2 align-items-center flex-nowrap">
            <div className="col-auto py-2 fw-bold text-nowrap">Fábrica</div>
              <div className="col-md-1">
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>No. Fábrica</label>
                {fabricas.length > 0 ? (
                  <>
                    <input className="form-control form-control-sm px-1 text-center" style={{ fontSize: '12px', height: '100%' }} list="fabricas-list" value={formData.noFabrica || ''} onChange={handleFabricaChange} autoComplete='off'/>
                    <datalist id="fabricas-list">
                      {fabricas.map((sapFabrica, index) => (
                        <option key={index} value={sapFabrica}>
                          {sapFabrica}
                        </option>
                      ))}
                    </datalist>
                  </>
                ) : (
                  <input type="text" id="noFabrica" className="form-control form-control-sm text-center" value={formData.noFabrica || ''} onChange={handleChange} readOnly={Boolean(formData.noSap && formData.noSap.startsWith("71"))}/>
                )}
              </div>
              <div className="col-md-3">
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Nombre de Fábrica</label>
                <textarea type="text" id="nombreFabrica" className="form-control form-control-sm text-center" value={formData.nombreFabrica || ''} placeholder={formData.noSap && String(formData.noSap).startsWith("71")? "": "Agregar Fábrica"} onChange={handleChange} readOnly={Boolean(formData.noSap && formData.noSap.startsWith("71"))}/>
              </div>
              <div className="col-md-2">
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Razón Social</label>
                <select id="razonSocial" className="form-select form-select-sm text-center" value={formData.razonSocial || ''} onChange={handleChange}>
                  <option value="">Seleccionar</option>
                  {razonSocial.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-auto d-flex align-items-center gap-2">
                <div>
                  <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Tipo de Orden</label>
                  <select id="tipoOrden" className="form-select form-select-sm text-center w-auto" value={formData.tipoOrden || ''} onChange={handleChange}>
                    <option value="">Seleccionar</option>
                    {tipoOrden.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </div>
                <div style={{ width: '80px' }}>
                <label className="text-muted d-block m-0" style={{ fontSize: '13px' }}>Moneda</label>
                <input type="text" id="moneda" className="form-control form-control-sm text-center" value={formData.moneda} onChange={handleChange} />
              </div>
              </div>
            </div>
          </div>

        <div className="row g-2 mb-3">
          <div className="col-2 p-3">
            <div>
            <span className="fw-bold d-block mb-2 border-0">Tipo de Contenedor:</span>
            <div className="d-flex justify-content-start gap-3 pt-2">
              {formData.centro==="SRTI-DIRECTOS" ?(
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="checkDirectos" checked={formData.tipoContenedor="D-Directos"} readOnly />
                  <label className="form-check-label" htmlFor="checkDirectos">D-Directos</label>
                  <br></br><input type="text" id="pod" className="form-control form-control-sm text-center" placeholder='** POD **' value={formData.pod} onChange={handleChange}></input>
                </div>
              ): (
                <>
                  <div className="form-check form-check-inline m-1">
                    <input className="form-check-input" type="checkbox" id="checkFull" checked={formData.tipoContenedor === 'Full'} onChange={() => handleCheckboxChange('tipoContenedor', 'Full')} />
                    <label className="form-check-label" htmlFor="checkFull">Full</label>
                  </div>
                  <div className="form-check form-check-inline m-1">
                    <input className="form-check-input" type="checkbox" id="checkConsolidado" checked={formData.tipoContenedor === 'Consolidado'} onChange={() => handleCheckboxChange('tipoContenedor', 'Consolidado')} />
                    <label className="form-check-label" htmlFor="checkConsolidado">Consolidado</label>
                  </div>
                </>
              )}
            </div>
            </div>
          </div>

          <div className="col-md-2 p-3 ms-md-4">
          <div>
            <span className="fw-bold d-block mb-1">Almacén:</span>
            <div className="d-flex justify-content-start gap-2 pt-1">
              {formData.centro === "SRTI-DIRECTOS" || formData.tipoOrden === "CI88 - Consumo Interno en el almacen 88" ? (
                <div className="form-check m-1">
                  <input className="form-check-input" type="checkbox" id="alm88" checked={formData.almacen="88"}/>
                  <label className="form-check-label fw-bold" htmlFor="alm88">88</label>
                </div>
              ) : (
                <>
                  <div className="form-check m-1">
                    <input className="form-check-input" type="checkbox" id="alm20" checked={formData.almacen === '20'} onChange={() => handleCheckboxChange('almacen', '20')} />
                    <label className="form-check-label" htmlFor="alm20">20</label>
                  </div>
                  <div className="form-check m-1">
                    <input className="form-check-input" type="checkbox" id="alm45" checked={formData.almacen === '45'} onChange={() => handleCheckboxChange('almacen', '45')} />
                    <label className="form-check-label" htmlFor="alm45">45</label>
                  </div>
                  <div className="form-check m-1">
                    <input className="form-check-input" type="checkbox" id="almManual" checked={formData.almacen === 'Manual'} onChange={() => handleCheckboxChange('almacen', 'Manual')} />
                    <label className="form-check-label" htmlFor="almManual">Manual</label>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

          <div className="col-md-3 p-3 ms-md-5">
            <span className="fw-bold d-block mb-1">Puerto de Embarque:</span>
            <div className="d-flex justify-content-start gap-2 pt-1">
              <div className="w-100">
                <input type="text" id="puertoEmbarque" className="form-control form-control-sm text-center" value={formData.puertoEmbarque} onChange={handleChange} />
              </div>
            </div>
            </div>
      
            <div className="col-md-2 p-3">
            <span className="fw-bold d-block mb-1">Centro:</span>
            <div className="d-flex justify-content-start gap-2 pt-1">
              <div className="w-100 border-secondary">
                <input id="centro" className="form-control form-control-sm border-0 border-bottom rounded-0 text-center w-auto" list='centro-lista' value={formData.centro || ""} onChange={handleChange} autoComplete="off"/>
                  <datalist id='centro-lista'>
                  {centro.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>))}
                </datalist>
              </div>
            </div>
        </div>
<div className="col-md-2 p-3">
                    <span className="fw-bold d-block text-center mb-2">¿Requiere NOM? <label style={{fontWeight:"bold", color:"#ff4949"}}> *</label></span>
                    <div className="d-flex justify-content-around">
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" id="nomSi" checked={formData.requiereNom === 'Si'} onChange={() => handleCheckboxChange('requiereNom', 'Si')} />
                        <label className="form-check-label" htmlFor="nomSi">Sí</label>
                      </div>
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" id="nomNo" checked={formData.requiereNom === 'No'} onChange={() => handleCheckboxChange('requiereNom', 'No')} />
                        <label className="form-check-label" htmlFor="nomNo">No</label>
                      </div>
                    </div>
        </div>
        </div>

        <div className="border border-secondary p-3 rounded position-relative mb-3">
          <span className="position-absolute fw-bold bg-white px-2" style={{ top: '-11px', left: '15px' }}>Sellos:</span>
          <div className="row g-2 mt-0">
            {sellos.map((columna, colIndex) => {
              const codigosSapSeleccionados = listaSellos.filter(s => {
                const codigo_s = String(s.codigo_sap || '').trim();
                return formData.sellos?.[codigo_s] || Object.keys(formData.sellos || {}).some(k => k.replace(/\D/g, '') === codigo_s && formData.sellos[k]);
              }).map(s => String(s.codigo_sap || '').trim());
              const tieneLongitud3Seleccionado = codigosSapSeleccionados.some(codigo => codigo.length === 3);
              const tieneLongitud1Seleccionado = codigosSapSeleccionados.some(codigo => codigo.length === 1 || codigo.length === 2);
              const sellosSeleccionados=Object.values(formData.sellos ||{}).filter(Boolean).length;
              return(
              <div key={colIndex} className="col">
                {columna.map((sello) => {
                  const selloActualLista = listaSellos.find(s => String(s.codigo_sap|| '').trim() === String(sello).replace(/\D/g, ''));
                  const longitudSelloActual = String(selloActualLista?.codigo_sap || '').trim().length;
                  const estaSeleccionado = !!(formData.sellos && formData.sellos[sello]);
                  let deshabilitado = false;
                  if (!estaSeleccionado){
                    if (tieneLongitud3Seleccionado) deshabilitado = true;
                    if (longitudSelloActual === 3 && tieneLongitud1Seleccionado) deshabilitado = true;
                    if((longitudSelloActual===2 || longitudSelloActual===1) && tieneLongitud3Seleccionado) deshabilitado=true;
                    if (longitudSelloActual === 3 && sellosSeleccionados >= 1) deshabilitado = true;
                    if (sellosSeleccionados >= 3) deshabilitado = true;
                  }
                  return(
                  <div key={sello} className="d-flex justify-content-start align-items-center mb-2 gap-2">
                    <span>{sello}</span>
                    <input className="form-check-input m-0" type="checkbox" checked={estaSeleccionado} onChange={() => handleSelloChange(sello)} disabled={deshabilitado}/>
                  </div>
                )})}
              </div>
            )})}
          </div>
        </div>
        
        <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1050 }}>
        <div className={`toast ${toastState.show ? 'show' : 'hide'} shadow`} role="alert" aria-live="assertive" aria-atomic="true">
          <div className="toast-header bg-primary text-white d-flex justify-content-between align-items-center">
            <strong className="me-auto"><i className="bi bi-info-circle me-2"></i>{toastState.titulo}</strong>
            <button type="button" className="btn-close btn-close-white" onClick={() => setToastState(prev => ({ ...prev, show: false }))} aria-label="Close"></button>
          </div>
          <div className="toast-body bg-white text-dark fw-medium p-3" style={{ fontSize: '13px', textAlign: 'justify' }}>
            {toastState.comentario}
          </div>
        </div>
      </div>
      
      <div className="d-flex justify-content-end align-items-center gap-2 mb-3 mt-5 no-pdf">
  <Stack direction="column" alignItems="center" spacing={0.5}>
    <label style={{marginLeft:'-150px', fontSize: "12px", whiteSpace: "nowrap" }}>Tipo de Cambio</label>
    <div style={{marginLeft:'-150px', width: "36px", height: "36px", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <img src={imagenTC}
        onMouseOver={(e) => {e.currentTarget.style.transform = "scale(20)"; e.currentTarget.style.zIndex = "50";}}
        onMouseOut={(e) => { e.currentTarget.style.transform = "scale(1)"; e.currentTarget.style.zIndex = "1";}} 
        alt="Descripción de la imagen" style={{ width: "36px", height: "36px", objectFit: "contain", cursor: "pointer", transform: "scale(1)", transformOrigin: "center center", transition: "transform 0.2s ease", zIndex: 1, position: "relative",        }}/>
    </div>
  </Stack>
  <button className="btn btn-outline-dark btn-sm fw-bold" onClick={() => (imagenTC ? window.open(imagenTC) : alert("sin imagen"))}>Tipos de Cambio</button>
  <button className="btn btn-light btn-sm border fw-bold" onClick={cambioPrecioManual}>{precioManual ? "Precio Automático" : "Precio Manual"}</button>
  <button className={`btn btn-white btn-sm border fw-bold ${!(formData.razonSocial && formData.razonSocial.trim() === "Parcelmobi") ? "disabled" : ""}`} onClick={() => setVerTabla(true)} disabled={!(formData.razonSocial && formData.razonSocial.trim() === "Parcelmobi")}>Ver Tabla</button>
  <button className="btn btn-danger btn-sm fw-bold px-3" onClick={eliminarTabla}>- Tabla</button>
  <button className="btn btn-success btn-sm fw-bold px-3" onClick={agregarTabla}>+ Tabla</button>
</div>
        {tablas.map((tabla, tIdx) => {
          const {totalMontoFabrica, totalMonto} = calcularTotalesTabla(tabla.filas);
          return (
            <div key={tIdx} className="mb-4 p-3 border border-secondary rounded bg-white seccion-tabla-completa">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div className="d-flex align-items-center gap-1 no-pdf">
                  <button className="btn btn-danger btn-sm fw-bold px-2 py-0" onClick={() => eliminarFila(tIdx)}>-</button>
                  <input type="text" className="form-control form-control-sm text-center bg-white border-0 mx-1 fw-bold" style={{ width: '55px', height: '24px', fontSize: '13px' }} min="1" value={tabla.cantFilas} onChange={(e) => handleCantidadFilas(tIdx, e.target.value)}/>
                  <button className="btn btn-success btn-sm fw-bold px-2 py-0" onClick={() => agregarFila(tIdx)}>+</button>
                </div>
                
                {formData.claveProveedor === 'ANEXO' && formData.terminoPago === 'ANEXO' && (
              <div className="d-flex align-items-center gap-2">
                <label className="fw-bold small text-muted mb-0">Término de pago:</label>
                <select className="form-select form-select-sm" value={tabla.c_pag || ''} onChange={(e) => handleCPagChange(tIdx, e.target.value)} style={{ width: '110px'}}>
                  <option value=""></option>
                  {listaCPag.map((item, idx) => (
                    <option key={idx} value={item.c_pag}>
                      {item.c_pag}
                    </option>
                  ))}
                </select>

                {tabla.descripcionCondPago && (
                  <span className="badge bg-light text-dark border p-2 small fw-bold">
                    {tabla.descripcionCondPago}
                  </span>
                )}
              </div>
              )}
                <div className="d-flex align-items-center border bloque-etd" style={{ fontSize: '14px', pageBreakInside: 'avoid', breakInside: 'avoid' }}>
                  <span className="px-3 py-1 fw-bold">ETD</span>
                  <input type="date" name="fechaHoy" className="form-control form-control-sm border-1 rounded-0 text-center" value={tabla.etd || ''} min={hoy} onChange={(e) => handleEtd(tIdx, e.target.value)} style={{ width: '120px' }} />
                </div>
              </div>

                <table className="table-bordered border-secondary table-sm align-middle mb-0 text-black text-center" data-click-to-select="true" data-multiple-select-row="true" style={{ width: '100%' }}>
                  <thead className="bg-light fw-bold align-middle text-center border-secondary" style={{ fontSize: '12px' }}>
                    <tr>
                      <th className="py-1">Código</th>
                      <th className="py-2">Clave</th>
                      <th className="py-2">Cantidad</th>
                      <th className="py-2">Días de inventario</th>
                      <th className="border-bottom-0 py-1">Precio Fábrica / Proveedor<br /> <span className='text-muted'>(Precio Unitario)</span></th>
                      <th className="border-bottom-0 py-1 ">Precio Fábrica / Proveedor<br /> <span className='text-muted'>(Monto Total)</span></th>
                      {(formData.razonSocial==="Parcelmobi" || formData.razonSocial==="Trading Specialties") && (
                        <>
                        <th className="border-bottom-0 py-1">Monto Total<br /> <span className='text-muted'>(Precio Unitario)</span></th>
                        <th className="border-bottom-0 py-1">Monto Total<br /> <span className='text-muted'>(Monto Total)</span></th>
                        </>
                      )}
                      {formData.almacen === "Manual" && (
                        <th className="border-bottom-0 py-2" style={{minWidth: '130px' }}>Almacén</th>
                      )}
                    </tr>
                  </thead>
                  
                  <tbody>
                    {tabla.filas.map((fila, fIdx) => {
                      const cod = String(fila.codigo || '').trim();
                      const priceCalc = esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0
                        ? Number(mapaPrecios[cod]).toFixed(4) : (fila.precioUnitarioMontoTotal || '');
                      const cantidadLimpia = String(fila.cantidad || '').replace(/,/g, '').trim(); 
                      const cantidadNum = parseFloat(cantidadLimpia) || 0;
                      const priceNum = parseFloat(priceCalc) || 0;
                      const montoTotalCalculado = ((esParcelmobi && mapaPrecios[cod] !== undefined && Number(mapaPrecios[cod]) > 0) && cantidadNum > 0) ? (cantidadNum * priceNum).toLocaleString('en-US', {minimumFractionDigits: 4, maximumFractionDigits: 4 }) : ((fila.montoTotal).toLocaleString('en-US', {minimumFractionDigits: 4, maximumFractionDigits: 4 }));
                        return (
                      <tr key={fIdx}>
                        <td className="col-pdf-codigo">
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-codigo`] = e)} className="form-control form-control-sm border-0 text-center" value={fila.codigo} onChange={(e) => handleFilaChange(tIdx, fIdx, 'codigo', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx,'codigo', e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'codigo')}/>
                        </td>
                        <td className="col-pdf-clave">
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-clave`] = e)} className="form-control form-control-sm border-0 text-center" value={fila.clave} onChange={(e) => handleFilaChange(tIdx, fIdx, 'clave', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx,'clave', e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'clave')}/>
                        </td>
                        <td className="col-pdf-cantidad">
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-cantidad`] = e)} className="form-control form-control-sm border-0 text-center" value={fila.cantidad} onChange={(e) => handleFilaChange(tIdx, fIdx, 'cantidad', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx, 'cantidad',e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'cantidad')}/>
                        </td>
                        <td className="col-pdf-dias">
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-diasInventario`] = e)} className="form-control form-control-sm border-0 text-center" value={fila.diasInventario} onChange={(e) => handleFilaChange(tIdx, fIdx, 'diasInventario', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx, 'diasInventario',e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'diasInventario')}/>
                        </td>
                        <td>
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-precioUnitarioFabrica`] = e)} className={`form-control form-control-sm border-0 text-center ${!precioManual && fila.precioUnitarioFabrica ? 'bg-light text-muted' : ''}`} value={fila.precioUnitarioFabrica} readOnly={!precioManual} onChange={(e) => handleFilaChange(tIdx, fIdx, 'precioUnitarioFabrica', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx, 'precioUnitarioFabrica', e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'precioUnitarioFabrica')}/>
                        </td>
                        <td>
                          <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-montoTotalFabrica`] = e)} className="form-control form-control-sm border-0 text-center" value={fila.montoTotalFabrica} readOnly onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'montoTotalFabrica')}/>
                        </td>
                        {(formData.razonSocial==="Parcelmobi" || formData.razonSocial==="Trading Specialties") &&(
                          <>
                          <td>
                            <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-precioUnitarioMontoTotal`] = e)} className="form-control form-control-sm border-0 text-center text-muted" 
                            value={priceCalc && mapaPrecios[cod] !== "" && mapaPrecios[cod] !== undefined
                                ? Number(mapaPrecios[cod]).toFixed(4) : (fila.precioUnitarioMontoTotal || '')}  
                            onChange={(e) => handleFilaChange(tIdx, fIdx, 'precioUnitarioMontoTotal', e.target.value)} onPaste={(e) => handlePegadoCodigos(tIdx, fIdx, 'precioUnitarioMontoTotal', e)} onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'precioUnitarioMontoTotal')}/>
                          </td>
                          <td>
                            <input type="text" ref={(e) => (celdaTabla.current[`input-${tIdx}-${fIdx}-montoTotal`] = e)} className="form-control form-control-sm border-0 text-center" value={montoTotalCalculado} readOnly onKeyDown={(e) => moverEntreTabla(e, tIdx, fIdx, 'montoTotal')}/>
                          </td>
                          </>
                        )}

                        {formData.almacen === "Manual" && (
                          <td className="px-2" style={{ minWidth: '130px' }}>
                            <select id={`almacenM-${tIdx}-${fIdx}`} className="form-select form-select-sm border-0 border-bottom rounded-0 bg-transparent text-center text-truncate shadow-none px-1" value={fila.almacenM || ''} onChange={(e) => handleFilaChange(tIdx, fIdx, 'almacenM', e.target.value)}>
                              <option value=""></option>
                                {almacenManual.map((item) => (
                                  <option key={item} value={item}>
                                    {item}
                                  </option>))}
                            </select>
                          </td>
                        )}
                      </tr>
                    )
                    })}
                    <tr className="fw-bold bg-white">
                      <td colSpan="5" className="text-end border-0 text-uppercase pe-3 pt-2">Monto de la Trial Order:</td>
                      <td className="border-secondary text-center ps-2 bg-light">${totalMontoFabrica.toLocaleString('en-US',{minimumFractionDigits:4, maximumFractionDigits:4})}</td>
                      {(formData.razonSocial==="Parcelmobi" || formData.razonSocial==="Trading Specialties") && (
                        <>
                          <td className="border-secondary text-end pe-2 bg-light"></td>
                          <td className="border-secondary text-center ps-2 bg-light">${totalMonto.toLocaleString('en-US',{minimumFractionDigits:4, maximumFractionDigits:4})}</td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
            </div>
          );
        })}
        {anexoSpec &&(
          <div className='d-flex flex-column align-items-center justify-content-center mt-4'>
            <div className="d-flex align-items-center justify-content-start mb-2 gap-2">
              <h5 className="fw-bold m-0 text-decoration-underline">ANEXO SPEC´s</h5>
              <button type='button' className='btn btn-danger btn-sm fw-bold px-2 py-0 no-pdf' onClick={()=>setFilasSpec(prev => prev.slice(0,-1))}>-</button>
              <button type='button' className='btn btn-success btn-sm fw-bold px-2 py-0 no-pdf' onClick={()=>setFilasSpec(prev => [...prev, {codigoSpec: "", descripcionSpec:""}])}>+</button>
            </div>
            <table className="table-bordered table-sm text-center w-auto">
              <thead>
                <tr>
                  <th style={{width:"30%"}}>Código</th><th>Descripción</th>
                </tr>
              </thead>
              <tbody>
                {filasSpec.map((fila, idx)=>(
                  <tr key={idx}>
                    <td>
                      <input type='text' className='form-control form-control-sm text-center border-0' value={fila.codigoSpec} 
                      onChange={(e)=>{
                        const nuevas=[...filasSpec]
                        nuevas[idx].codigoSpec=e.target.value;
                        setFilasSpec(nuevas)
                      }}></input>
                    </td>
                    <td>
                      <textarea rows={"1"} className="form-control form-control-sm text-center border-0" style={{ resize: 'none' }} value={fila.descripcionSpec}
                        onChange={(e) => {
                          const nuevas=[...filasSpec];
                          nuevas[idx].descripcionSpec = e.target.value;
                          setFilasSpec(nuevas);
                        }}></textarea>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )} 
        <div className="tabla-parcel mt-5 p-3 bg-white bloque-etd" style={{ display: 'none'}}>
          <div className="row g-3 mb-4 p-3 bg-light rounded border border-light-subtle">
            <div className="col-4 text-center border-end border-light-subtle">
              <span className="text-muted d-block fw-bold small">SAP No.</span>
              <h4 className="fw-bold m-0 text-dark">{formData.noSap || "------"}</h4>
            </div>
            <div className="col-8 ps-4">
              <span className="text-muted d-block fw-bold small">Supplier</span>
              <h4 className="fw-bold m-0" style={{ color: '#F29111' }}>{formData.nombreProveedor || "-----------"}</h4>
            </div>
          </div>

          <table className="table table-bordered table-sm text-center align-middle mb-0 bg-white">
            <thead>
              <tr className="bg-dark text-white fw-bold">
                <th>Código</th>
                <th>Clave</th>
                {(formData.moneda || 'USD').toUpperCase() !== 'USD' ? (
                  <>
                    <th>Fob Price {(formData.moneda || '').toUpperCase()}</th>
                    <th>% ({(formData.moneda || '').toUpperCase()} a MXN)</th>
                    <th>Fob Price USD (MXN a USD)</th>
                  </>
                ) : (
                  <th>Fob Price USD</th>
                )}
                <th>%</th>
                <th>Price</th>
                <th>Base 100</th>
                <th>% Variación</th>
              </tr>
            </thead>
            <tbody>
              {datosUnicos.length === 0 ? (
                <tr><td colSpan={(formData.moneda || 'USD').toUpperCase() !== 'USD' ? '9' : '7'} className="text-muted py-2 fw-bold">Sin códigos ingresados</td></tr>
              ) : (
                datosUnicos.map((item, index) => (
                  <tr key={`item-parcel-${index}-${item.codigo}`}>
                    <td className="fw-bold text-dark bg-light-subtle">{item.codigo}</td>
                    <td>{item.clave}</td>
                    {(formData.moneda || 'USD').toUpperCase() !== 'USD' ? (
                      <>
                        <td>${(Number(item.fobOriginal) || 0).toFixed(4)}</td>
                        <td>${(Number(item.fobMxn) || 0).toFixed(4)}</td>
                        <td>${(Number(item.fob) || 0).toFixed(4)}</td>
                      </>
                    ) : (
                      <td>${(Number(item.fob) || 0).toFixed(4)}</td>
                    )}
                    <td>{(Number(item.porcentaje) || 0).toFixed(2)}%</td>
                    <td>${(Number(item.price) || 0).toFixed(4)}</td>
                    <td>{(Number(item.base100) || 0).toFixed(2)}</td>
                    <td>{(Number(item.variacion) || 0).toFixed(2)}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {verTabla && (
        <div className="modal d-block d-flex align-items-center justify-content-center" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.55)', position: 'fixed', top: 20, left: 0, width: '100%', height: '100%', zIndex: 1100 }}>
          <div className="modal-dialog modal-xl modal-dialog-scrollable" style={{ maxWidth: '100%' }}>
            <div className="modal-content border-0 shadow-lg rounded">
              <div className="modal-body p-4 bg-light">
                <div className="row g-3 mb-4 p-4 shadow-sm">
                  <div className="col-md-4 text-center border-end border-light-subtle">
                    <span className="text-muted d-block fw-bold small tracking-wider">No. SAP</span>
                    <h2 className="fw-bold m-0 text-dark">{formData.noSap || "------"}</h2>
                  </div>
                  <div className="col-md-8 ps-md-4 d-flex flex-column justify-content-center">
                    <span className="text-muted d-block fw-bold small tracking-wider">Supplier</span>
                    <h2 className="fw-bold m-0" style={{ color: '#F29111', fontSize: '2rem', lineHeight: '1.2' }}>
                      {formData.nombreProveedor || "-----------"}
                    </h2>
                  </div>
                </div>

                  <table className="table table-bordered align-middle mb-0 text-center table-sm" style={{ fontSize: '20px' }}>
                    <thead>
                      <tr>
                        <th className="py-3 px-3">Código</th>
                        <th className="py-3 px-3">Clave</th>
                        {(formData.moneda || 'USD').toUpperCase() !== 'USD' ? (
                        <>
                          <th className="py-3 px-3">Fob Price <br></br>{(formData.moneda || '').toUpperCase()}</th>
                          <th className="py-3 px-3">${(cambios[formData.moneda || ""]).toFixed(4)}<br></br>({(formData.moneda || '').toUpperCase()} a MXN) <br></br>%</th>
                          <th className="py-3 px-3">${(cambios[ "USD"]).toFixed(4)}<br></br>(MXN a USD) <br></br>Fob Price USD</th>
                        </>
                        ) : (
                          <th className="py-3 px-3">Fob Price USD</th>
                        )}
                        <th className="py-3 px-3">%</th>
                        <th className="py-3 px-3">Price</th>
                        <th className="py-3 px-3">Base 100</th>
                        <th className="py-3 px-3">% Variación</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {datosUnicos.length === 0 ? (
                        <tr><td colSpan={(formData.moneda || 'USD').toUpperCase() !== 'USD' ? '9' : '7'} className="text-muted py-4 fw-bold">Sin códigos ingresados</td></tr>
                      ) : (
                        datosUnicos.map((item, index) => {
                          const colorfondomxn = formData.moneda === 'MXN' ? { backgroundColor: '#fbfcc4' } : {};
                          return (
                          <tr key={index} className="fw-medium text-muted">
                            <td className="text-center fw-bold text-dark bg-light-subtle">{item.codigo}</td>
                            <td><span className="text-center px-2 py-1">{item.clave}</span></td>
                            {(formData.moneda || 'USD').toUpperCase() !== 'USD' ? (
                            <>
                              <td><span className="text-center px-2">${(Number(item.fobOriginal) || 0).toFixed(4)}</span></td>
                              <td><span className="text-center px-2 fw-bold text-dark">${(Number(item.fobMxn) || 0).toFixed(4)}</span></td>
                              <td><span className="text-center px-2 fw-bold ">${(Number(item.fob) || 0).toFixed(4)}</span></td>
                            </>
                            ) : (
                              <td><span className="text-center px-2">${(Number(item.fob) || 0).toFixed(4)}</span></td>
                            )}
                            <td className="text-center fw-bold py-3" style={colorfondomxn}>
                          {item.porcentaje !== "" ? `${(Number(item.porcentaje) || 0).toFixed(2)}%` : ""}
                        </td>
                        <td className="text-center fw-bold text-success py-3" style={colorfondomxn}>
                          {item.price !== "" ? `$${(Number(item.price) || 0).toFixed(4)}` : ""}
                        </td>
                        <td className="text-center fw-bold py-3" style={colorfondomxn}>
                          {item.base100 !== "" ? (Number(item.base100) || 0).toFixed(2) : ""}
                        </td>
                        <td className="py-3" style={colorfondomxn}>
                          <span className="text-center">
                            {item.variacion !== "" ? `${(Number(item.variacion) || 0).toFixed(2)}%` : ""}
                          </span>
                        </td>
                          </tr>
                        )})
                      )}
                    </tbody>
                  </table>
              </div>
              <div className="modal-footer bg-light px-4 py-2 border-top">
                <button type="button" className="btn btn-success btn-sm fw-bold shadow-sm px-4" onClick={ExcelParcelmobiTrial} disabled={datosUnicos.length===0}>Descargar Excel</button>
                <button type="button" className="btn btn-secondary btn-sm fw-bold shadow-sm px-4" onClick={() => setVerTabla(false)}>Cerrar</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className='d-flex justify-content-end gap-3 mb-3 mt-3 my-3'>
        <button className="btn btn-primary btn-sm fw-bold px-3" onClick={()=>setSiguiente(true)}>Siguiente</button>
      </div> 
    </div>
  )};
export default FormatoTrial;