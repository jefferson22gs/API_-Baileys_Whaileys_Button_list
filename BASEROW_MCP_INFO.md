# 🔗 BASEROW MCP - Configuração

## 🎯 O QUE É MCP?

MCP (Model Context Protocol) permite que a IA acesse e modifique o Baserow diretamente, sem precisar de scripts ou API manual.

## 🔑 SUA URL MCP

```
http://192.168.1.71/mcp/xPQ6LvzjyDF8umFty3bSZa1nfz0CxNfW/sse
```

⚠️ **IMPORTANTE:** Trate esta URL como uma senha! Ela tem permissão total para modificar dados no Baserow.

## 🚀 COMO USAR

### Opção 1: Claude Desktop

Se você usa Claude Desktop:

1. Abra configurações: `⌘+,` (Mac) ou `Ctrl+,` (Windows)
2. Vá em "Develop" → "Edit Config"
3. Adicione no `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "Baserow MCP": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "http://192.168.1.71/mcp/xPQ6LvzjyDF8umFty3bSZa1nfz0CxNfW/sse"
      ]
    }
  }
}
```

4. Reinicie Claude Desktop
5. Agora Claude pode criar/editar campos no Baserow!

### Opção 2: Cursor

Se você usa Cursor:

1. Abra configurações
2. Adicione o MCP server
3. Use a mesma URL

### Opção 3: Windsurf

Similar ao Claude Desktop.

## 🎯 VANTAGENS

Com MCP configurado:
- ✅ IA pode criar campos automaticamente
- ✅ IA pode adicionar posts
- ✅ IA pode modificar dados
- ✅ Sem necessidade de scripts manuais

## ⚠️ SEGURANÇA

- 🔒 Não compartilhe a URL MCP
- 🔒 Ela tem acesso total ao Baserow
- 🔒 Trate como senha

## 📝 PARA ESTE PROJETO

Como você está usando o navegador web (não Claude Desktop), vamos continuar criando os campos manualmente seguindo o guia `BASEROW_CRIAR_CAMPOS_MANUAL.md`.

Mas se você instalar Claude Desktop no futuro, poderá usar o MCP para automatizar tudo!

---

**Criado por:** Antigravity AI Assistant  
**Data:** 2025-11-24
