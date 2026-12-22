# Plim Plim na Erva Doce

Na pasta do projeto, execute `python3 servidor_https.py` no Mac com Python 3 e OpenSSL disponíveis. Mantenha o servidor ativo e o tablet na mesma rede. Acrescente `?home=mascote` ao endereço exibido, logo depois da barra final. O endereço sem parâmetro continua abrindo a assistente em retrato. Use `?home=classica` para ver a versão de corpo inteiro.

Para uma demonstração no próprio computador, também é possível abrir `Assistente_Erva_Doce.html?home=mascote` no endereço de um servidor HTTP local. Mantenha a pasta `plim-plim` ao lado do HTML. O microfone no tablet pode exigir HTTPS com um certificado válido para o endereço de acesso. O pacote não inclui chaves nem perfis de confiança. O servidor gera um certificado de desenvolvimento e pode substituí-lo se o IP mudar.

## Roteiro de demonstração

1. Toque em **Ouvir Plim Plim** para escutar a apresentação. Para começar o atendimento, toque na área central.
2. Escolha **Me ajude a escolher**, **Alimentação saudável**, **Café da manhã** e **Sem glúten**. Abra o produto para ver a foto, a descrição e a orientação da equipe.
3. Volte aos resultados e toque em **Fazer uma nova escolha**. Em **Já sei o que procuro**, digite “Queria alguns alimentos sem glúten” e toque em **Buscar**. O catálogo de demonstração tem cinco opções para esse pedido.
4. Use **Falar** para uma entrada pelo microfone. Aguarde o aviso de escuta antes de falar. A narração do mascote aguarda a liberação da captura.
5. **Recomeçar** ou 30 segundos sem interação durante o atendimento retornam à abertura com a narração desligada.

A voz é sintetizada pelo sistema em português do Brasil. O movimento da boca é aproximado. A voz disponível varia por dispositivo. O reconhecimento de fala e as fotos externas dos produtos podem depender da internet. Os desenhos e gestos do mascote são carregados localmente.

## Testes

Com Node.js instalado, execute `node tests/voice-search.test.cjs` na raiz do projeto. Os testes simulam o microfone, a síntese de fala e o tempo de inatividade. Confira também a saída de som e a captação no tablet que será usado na loja.
