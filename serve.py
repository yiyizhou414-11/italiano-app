import http.server, socketserver, functools
DIR = "/Users/yiyizhou/Documents/Claude/italiano-app"
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIR)
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", 8123), Handler) as httpd:
    httpd.serve_forever()
