# Assistente Erva Doce | Integração com o catálogo da matriz

Guia para quem vai modificar o projeto Assistente de compras. Validado em 15/12/2026 com a API local da loja 6. Este guia substitui as instruções de porta do pacote anterior para o piloto no Mac.

## Entrega esperada

Integre o catálogo ao Assistente_Erva_Doce.html e ao servidor_https.py existentes. Preserve a identidade visual, a mascote, a navegação, o microfone e a seleção por voz. Use a API nas telas “Já sei o que procuro”, “Promoções na loja” e no detalhe. Preserve a curadoria de “Me ajude a escolher” até que cada sugestão tenha um ID de variante confirmado. Retire ofertas fictícias das telas de clientes. Não altere o banco nem inclua credenciais no frontend.

## 1. Conexão

O tablet abre o endereço HTTPS habitual do assistente, normalmente na porta 8443. Na mesma origem, /api/v1/ é encaminhado pelo servidor Python para http://127.0.0.1:8773/api/v1/ no Mac. O Mac executa a API e o servidor HTTPS juntos. O navegador do iPad nunca deve usar 127.0.0.1 para acessar o Mac. A porta 8772 ainda atende o CSV de desenvolvimento. Não use a ponte antiga que aponta para ela.

1. No Mac, verifique [status da API](http://127.0.0.1:8773/api/v1/status). Se estiver desligada, abra Banco de dados/api_assistente/Testar_Db2.command, autentique-se no Terminal e deixe a janela aberta. Não inicie outra instância se o endereço já responder. Essa versão usa o SELECT fixo da consulta 48. A conta precisa ter acesso de leitura às tabelas. A restrição efetiva da conta depende de conferência pela TI.
2. Extraia o ZIP e copie ponte.py e cliente.js para a mesma pasta de servidor_https.py. Se houver versões anteriores, confira alterações locais e preserve uma cópia. Se recebeu só este guia, os dois arquivos estão em Banco de dados/integracao_assistente no Mac.
3. Em servidor_https.py, importe no topo

```python
from ponte import catalogo_http
```

4. Dentro de Handler.send_head, logo após a linha existente `path = url.path`, antes da verificação de public_paths, inclua

```python
        if path.startswith('/api/v1/'):
            return catalogo_http(self)
```

5. Reinicie o HTTPS. Abra /api/v1/status no mesmo host HTTPS usado pelo tablet. Confirme fonte igual a db2, loja igual a 6 e precos_do_dia igual a true. Confira também /api/v1/cliente.js. Não adicione o diretório inteiro da API à lista de arquivos públicos. A ponte atende o módulo JS e as rotas de leitura. Use apenas na rede autorizada. Mantenha o Db2 e as credenciais fora do tablet.
6. Se a API mudar de máquina, a ponte local deixa de alcançá-la. Prefira mover os dois serviços juntos. Só altere a porta em ponte.py se a nova porta já responder com fonte db2.

## 2. Cliente JavaScript

Insira o módulo no HTML e inicialize os controles de catálogo depois do carregamento. O script clássico existente pode chamar window.catalogoLoja. Não dependa de uma variável global antes do evento.

```html
<script type="module">
  import { criarCatalogo } from '/api/v1/cliente.js';
  window.catalogoLoja = criarCatalogo();
  window.dispatchEvent(new Event('catalogo-pronto'));
</script>
```

Exemplo executável no console da página depois de carregar o módulo

```js
const api = window.catalogoLoja;
const status = await api.status();
if (status.fonte !== 'db2' || status.loja !== 6) throw Error('Confira a fonte');
const secoes = await api.categorias();
const busca = await api.buscar({q:'semente chia preta',pagina:1,limite:12});
const produto = busca.itens.length ? await api.detalhe(busca.itens[0].id) : null;
const ofertas = await api.promocoes({pagina:1,limite:12});
console.log(status, secoes.itens.length, produto, ofertas.total);
```

## 3. Adaptar a tela atual

- Hoje searchCatalog, storeOffers e visibleProducts devolvem arrays imediatamente. Mantenha visibleProducts síncrona, lendo o array da tela. Faça a chamada assíncrona ao entrar na etapa 7 de ofertas ou ao confirmar a busca na etapa 6. Atualize o array, depois renderize. Não faça chamadas de rede dentro da renderização.
- Na busca digitada, espere 300 ms e pelo menos duas letras. Use AbortController e passe signal como segundo argumento de buscar ou promocoes. Descarte respostas atrasadas ao mudar de tela. Uma busca por voz deve usar a mesma lista e ordem que a tela. Remova palavras de comando antes de consultar. A API faz busca por termos, sem interpretação de frases.
- Comece com 12 itens. Ao tocar em “Ver mais”, incremente pagina e acrescente os resultados sem repetir IDs. Ao alterar o termo ou seção, volte à página 1. Guarde posição e filtros ao voltar do detalhe. Na reinicialização por inatividade, limpe a busca e os resultados do cliente anterior.
- Para reutilizar productCard, converta id em id, nome em name, marca em brand e categoria em descrição curta. Adapte productImage para usar miniatura na lista e imagem no detalhe. Tente a imagem principal se a miniatura falhar e depois mostre o estado sem foto. Evite repetição infinita no onerror.
- Em openProduct, recupere o detalhe pelo id composto, sem usar a posição da lista como identificador. O método detalhe já extrai item. Aceite dados ausentes. Insira valores por textContent ou escapeHtml. Não renderize texto do ERP como HTML.
- Em offerLabel use oferta da API, nunca os valores de demonstração de localizacoes.json. No fluxo guiado, associe os apelidos antigos aos IDs do ERP manualmente. Não vincule por semelhança do nome. Sem associação confirmada, omita preço e oferta. Não use tags vazias como evidência de que um produto atende a uma restrição alimentar.

## 4. Contrato da API

Todas as rotas usam GET relativo a /api/v1/. Respostas em JSON com loja, fonte, data, precos_do_dia e moeda. data é a data da consulta no banco. carregado_em no status registra a conclusão da carga no Mac, em horário de Maceió.

| Rota | Retorno |
|---|---|
| status | total, com_imagem, ofertas, carregado_em e cache_segundos |
| categorias | itens com id da seção, nome e total |
| produtos?q=chia%20preta | Lista paginada com todas as palavras, sem diferenciar acentos ou maiúsculas |
| produtos?ean=2877 | Código exato preservado como texto, inclusive códigos internos |
| produtos?secao=18&foto=1 | Filtra pela seção e presença de URL |
| produtos?tag=lanche | Tag exata previamente cadastrada |
| produtos/1007744-1007744 | item com ficha da variante |
| promocoes | Ofertas do dia com os mesmos filtros de produtos |

Listas retornam total, pagina, limite e itens. O padrão é 24 e o limite máximo é 100. Continue enquanto pagina × limite for menor que total. Não repita parâmetros. A loja é fixa. A busca considera nome, EAN, categoria, marca, ingredientes e tags preenchidos. O texto comercial não entra na busca. Não prometa busca completa por ingredientes.

| Campo do item | Tratamento |
|---|---|
| id, nome, ean | IDPRODUTO-IDSUBPRODUTO como texto, nome com variante e código opcional |
| secao, categoria | Código e descrição comercial da seção. Não indicam prateleira |
| preco, unidade | Decimal em texto, em reais por unidade de venda. Se nulo, indicar consulta à equipe |
| oferta | Nula ou objeto com preco, inicio, fim e minimo. Mostrar a condição quando Number(minimo) > 0 |
| imagem, miniatura | URLs opcionais do cdn.cisslive.com.br. O tablet precisa alcançar o CDN |
| saldo | positivo, nao_positivo ou desconhecido. É o sinal do saldo do local 15, sem dedução de reservas |
| marca, setor, prateleira, tags | Dados complementares opcionais de extras.json, vinculados pelo id composto |
| descricao, especificacao | Só no detalhe. Propriedades 1001 e 23 do ERP, quando preenchidas |
| ingredientes, alergenicos | Só no detalhe, dependem de cadastro complementar revisado |

Na consulta de teste, 1007744-1007744 correspondeu a Semente de Chia Preta a Granel, R$ 34,10 por KG. A tela antiga usa 100 g. Mostre o preço por kg conforme a fonte. Não associe R$ 34,10 a 100 g. Para UN use o preço da unidade. Não converta embalagens desconhecidas automaticamente.

O preço promocional é o de varejo da política de preços com vigência e valor inferior ao normal. Confirme condições no caixa antes do piloto público. Não cobre necessariamente campanhas, clubes ou descontos personalizados. Não exiba saldo como garantia de disponibilidade. Quando faltar localização, encaminhe à vendedora. Não deduza composição ou ausência de alergênicos pela categoria.

## 5. Estados e desempenho

- Uma lista vazia com HTTP 200 significa ausência de resultados. HTTP 400 indica filtro inválido, 404 indica rota ou item inexistente, 405 indica método não aceito e 503 indica catálogo ou preço indisponível. O cliente lança Error com status e dados para respostas JSON de erro. Trate também falhas de rede e ignore cancelamentos intencionais.
- Em indisponibilidade, ofereça “Tentar novamente” por toque e “Falar com a equipe”. Não use novas tentativas em sequência. Não substitua a falha por oferta fictícia ou por CSV. Com precos_do_dia falso, esconda os preços. A rota de ofertas pode devolver 503.
- Use uma instância compartilhada da API. Cada processo tem seu próprio cache. Após 300 segundos, na virada do dia ou na inicialização, a próxima carga lê o catálogo completo. As demais requisições aguardam durante a carga. A ponte aguarda até 15 segundos. Mostre carregamento e evite chamadas periódicas a status em cada tablet.
- A tela aberta não recebe atualizações automáticas. Renove a busca ao iniciar novo atendimento e consulte o detalhe ao abrir o produto. Não guarde preços permanentemente no navegador. Não registre CPF, áudio ou consultas pessoais nos logs.

## 6. Aceite e limites dos testes

A ponte deste pacote foi testada com cliente.js em um servidor HTTP temporário contra a API Db2 na porta 8773. Foram verificadas as cinco operações. A amostra tinha 9.364 variantes, 53 seções e 357 ofertas. Esses números são referências da data, não constantes.

Após integrar ao projeto, valide no HTTPS real e no iPad a busca por chia, o código 2877, uma oferta, um item sem imagem, uma busca sem resultado, paginação, toque, voz e retorno. Confirme que duas consultas em menos de cinco minutos mantêm carregado_em e que a primeira após o vencimento o atualiza. Compare com uma alteração normal no CISS, sem escrever no banco para testar. O acesso da conta exclusivamente por leitura e o impacto sobre o servidor ainda precisam de confirmação pela TI.
