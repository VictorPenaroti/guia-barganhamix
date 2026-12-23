# Guia BarganhaMix

Abra `index.html` no navegador. O site é estático e pode ser colocado na raiz de um repositório do GitHub Pages na etapa de publicação.

## Trocar ou incluir um print

1. Coloque o arquivo de imagem na pasta `imagens`.
2. Na página do tutorial, insira o modelo abaixo dentro da `step-body`, logo após a instrução correspondente.
3. Atualize `href` e `src` para a mesma imagem, ajuste as dimensões para as do arquivo e escreva um texto alternativo e uma legenda que expliquem o que a imagem mostra.
4. Teste a ampliação e confira se os dados do print podem aparecer no manual.

```html
<figure class="tutorial-print">
  <a class="print-link" href="imagens/nome-do-print.png">
    <img src="imagens/nome-do-print.png" alt="Descreva o trecho relevante da tela" loading="lazy">
    <span>Ampliar imagem</span>
  </a>
  <figcaption>Informe o que localizar na tela.</figcaption>
</figure>
```

## Adicionar um tutorial

Nas descrições dos cabeçalhos, use quebras de linha entre ideias completas. Quando houver uma lista curta de canais, deixe-a junta na linha seguinte sempre que houver espaço.

1. Copie a página de um tutorial. Ajuste título, Quando usar, Fluxograma, Passo a passo, Erros comuns, Quem chamar, responsável e data de atualização.
2. Reutilize os cartões `<details class="step" name="passos">`. Numere os cartões na ordem de leitura, adicione um `id` a cada `step-body` e use `open` no cartão que deve iniciar expandido. Aponte os links do fluxograma para os IDs correspondentes.
3. Na página inicial, copie um item `data-procedure` na etapa correspondente. Para itens pendentes, use a lista **Em preparação** e indique a etapa em `data-stage`. Atualize a etiqueta do sistema e os termos de busca em `data-keywords`. Use `data-warehouse="sp"`, `"jacarei"`, `"sp jacarei"` ou um valor vazio quando o galpão estiver pendente. Para apontar a uma etapa específica, adicione um `id` à `step-body` e use `arquivo.html#id`.
4. Adicione o tutorial ao menu `Tutoriais` no cabeçalho de cada página. Marque o link da página atual com `aria-current="page"`.

## Antes de publicar

Confirme a vigência dos horários do Flex de dezembro, a orientação da equipe sobre a nota do Flex, a data pedida no controle de reembolso e os marcadores e depósitos usados na reposição. Revise os textos e prints para remover dados de clientes, pedidos reais e informações internas que não devem ficar públicas.


## Manutenção da branch de revisão

Use Node 26 e npm com Chrome instalado. Execute na raiz do projeto.

~~~sh
npm ci --ignore-scripts
npm run build
npm test
npm run dev
~~~

Abra http://127.0.0.1:4190/ na máquina local. Para usar Edge no PowerShell, defina $env:CHANNEL="msedge" antes de npm test. Os testes usam um perfil temporário. As imagens comparativas e buscas ficam em evidencias, fora do Git. Para repetir a medição, exporte o commit 9586888 em evidencias/base e execute node medir.mjs no mesmo ambiente. Compare a lista de alterações com git diff --stat main...HEAD.

Use pedidos.tailwind.css como fonte. O build recompila pedidos.css e gera catalogo.js a partir das linhas data-procedure da home e dos alvos. Mantenha os IDs. A chave data-paused no details continua mandando na disponibilidade. Não reative apenas retirando o atributo sem validar resumo, estilos, links e autorização editorial. Os avisos data-editorial são gerados. Recompile mesmo quando só alterar HTML. O script build:pedidos-imagens é legado e não participa do build de produção.

Em horarios.html, mantenha data-key estável, atualize data-event, datetime, texto visível e data-short juntos somente após autorização. Recompile e confira as duas páginas, os textos dos tutoriais e o PDF separadamente. O relógio usa São Paulo. Sem validação de calendário de feriados, confirme a vigência em dias especiais. Não deduza execução de uma tarefa pela passagem do horário.

Antes de publicar, confirme a classificação dos dados, rode testes e confira git diff após repetir o build. Em revisão por pull request, exigir instalação limpa, build, verificação de arquivos gerados e testes. Não enviar evidencias, node_modules, cópias de teste nem documentos internos sem aprovação. Manter o subcaminho /guia-barganhamix/ ou adaptar 404.html. Publicar apenas com aprovação explícita e pelo fluxo autorizado do repositório. Para voltar atrás, usar a versão anteriormente aprovada em nova branch ou reverter os commits selecionados em ordem inversa, repetir os testes e pedir revisão. Não reescrever histórico.
