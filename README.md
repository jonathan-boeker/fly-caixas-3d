# Fly — caixas 3D

Site 3D para visualizar caixas: você define o tamanho da caixa principal,
adiciona caixas menores que se encaixam automaticamente dentro dela
(prateleiras de cima/baixo/lados), cada uma com cor transparente e uma letra.

## Como rodar

Não precisa de Node/npm. Use o servidor incluso:

```bash
cd ~/Downloads/fly
./start.sh
```

Depois abra **http://localhost:8080** no navegador.

## Funcionalidades

- **Tamanho da caixa principal** (largura/altura/profundidade) ajustado em tempo real
- **Caixas menores** encaixadas automaticamente (botão "+ Adicionar caixa")
- **Rotação com o mouse** (arrastar), zoom com scroll, pan com botão direito
- Cada caixa menor tem **cor distinta**, quase transparente, e **uma letra** (A, B, C...)
- Botões **ocultar** (👁/🚫) e **excluir** (✕) por caixa
- **Limpar tudo** para começar do zero