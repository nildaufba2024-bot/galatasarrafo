# Galatassarrafo FC

Prévia isolada da matriz TR Cardápio para Pro Clubs / E-Sports. A tela inicial usa a imagem de referência fornecida, com áreas de toque transparentes que abrem seções reais e dados configuráveis.

## Prévia local

Requer Node.js 18 ou superior. Execute `npm run dev` e abra `http://127.0.0.1:4176/`. A prévia e o service worker ficam apenas neste projeto; nenhum deploy foi feito.

## Configuração oficial

A tela inicial exibe a imagem enviada em `public/reference-atmosphere.png`; os cartões são botões reais sobre a arte. Títulos abre `public/titles-poster.png`, Recrutamento abre `public/recruitment-poster.png` e Escalação abre `public/lineup-poster.png`; as imagens podem ser ampliadas. O escudo separado está em `public/crest.png`. O Instagram oficial está configurado em `data/client-config.js`. Sem número oficial, o botão de contato informa que o canal está em configuração.

As exceções de horário usam datas `AAAA-MM-DD` e substituem a agenda recorrente naquela data. Fechamento: `{ date: 'AAAA-MM-DD', closed: true }`. Horário extraordinário: `{ date: 'AAAA-MM-DD', start: '20:00', end: '23:00' }`.

Os dados de elenco, resultados, títulos, eventos e partidas ficam em arrays no mesmo arquivo de configuração. Estados vazios são exibidos até que o clube forneça dados oficiais.

## Verificação

`npm run check` valida a sintaxe dos scripts. `npm run test:hours` cobre o fuso, sessões online e offline, exceções, destinos dos botões e contato sem configuração. A agenda atualiza a cada 30 segundos. O service worker mantém em cache os arquivos essenciais para abertura offline. Para instalar no iOS, use Compartilhar → Adicionar à Tela de Início; em navegadores Android compatíveis, use o comando Instalar aplicativo.
