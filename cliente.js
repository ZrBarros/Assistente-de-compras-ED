export function criarCatalogo(base='/api/v1/') {
  async function get(rota, filtros={}, signal) {
    const url=new URL(base+rota,location.href);
    for(const [k,v] of Object.entries(filtros)) if(v!=null && v!=='') url.searchParams.set(k,v);
    const res=await fetch(url,{signal,cache:'no-store'});
    const dados=await res.json();
    if(!res.ok) throw Object.assign(new Error(dados.erro),{status:res.status,dados});
    if (dados.fonte !== 'db2' || dados.loja !== 6) {
      throw new Error('Fonte de catálogo inesperada');
    }
    return dados;
  }
  return {
    status:()=>get('status'),
    categorias:()=>get('categorias'),
    buscar:(filtros,signal)=>get('produtos',filtros,signal),
    promocoes:(filtros,signal)=>get('promocoes',filtros,signal),
    detalhe:async(id,signal)=>{
      if(!/^[0-9]+-[0-9]+$/.test(id)) throw new Error('Código inválido');
      const dados = await get('produtos/'+id,{},signal);
      if (!dados.item || dados.item.id !== id) throw new Error('Variante inválida');
      return {...dados.item, precos_do_dia:dados.precos_do_dia, data:dados.data};
    }
  };
}
