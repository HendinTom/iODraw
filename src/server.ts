import * as http from "http";
import { validateToken, validatePngMagicBytes, validatePayloadSize } from "./validation";

export interface DrawingServerOptions {
	/** Returns the currently-configured shared token (read each request so regeneration takes effect). */
	getToken: () => string;
	/** Called with the validated PNG buffer. Resolve to send 200, reject to send 500. */
	onDrawing: (png: Buffer) => Promise<void>;
	/** Optional hook for logging unexpected errors. */
	onError?: (err: unknown) => void;
}

/**
 * Local HTTP receiver for the iPad. Runs for the whole Obsidian session and
 * accepts `POST /drawing`. Binds to 0.0.0.0 so the iPad can reach it over LAN.
 *
 * Rejections: 403 (bad token), 413 (>20 MB), 400 (not a PNG), 404 (other routes).
 */
export class DrawingServer {
	private server: http.Server | null = null;

	constructor(private readonly options: DrawingServerOptions) {}

	start(port: number): Promise<void> {
		return new Promise((resolve, reject) => {
			const server = http.createServer((req, res) => this.handle(req, res));
			server.once("error", reject);
			server.listen(port, "0.0.0.0", () => {
				server.off("error", reject);
				resolve();
			});
			this.server = server;
		});
	}

	stop(): Promise<void> {
		return new Promise((resolve) => {
			if (!this.server) return resolve();
			this.server.close(() => resolve());
			this.server = null;
		});
	}

	private handle(req: http.IncomingMessage, res: http.ServerResponse): void {
		if (req.method !== "POST" || req.url !== "/drawing") {
			res.writeHead(404).end();
			return;
		}

		const header = req.headers["x-drawing-token"];
		const token = Array.isArray(header) ? header[0] : header;
		if (!validateToken(token, this.options.getToken())) {
			res.writeHead(403).end();
			return;
		}

		const chunks: Buffer[] = [];
		let size = 0;
		let aborted = false;

		req.on("data", (chunk: Buffer) => {
			if (aborted) return;
			size += chunk.length;
			if (!validatePayloadSize(size)) {
				aborted = true;
				res.writeHead(413).end();
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});

		req.on("end", async () => {
			if (aborted) return;
			const body = Buffer.concat(chunks);
			if (!validatePngMagicBytes(body)) {
				res.writeHead(400).end();
				return;
			}
			try {
				await this.options.onDrawing(body);
				res.writeHead(200, { "Content-Type": "application/json" }).end(
					JSON.stringify({ ok: true })
				);
			} catch (err) {
				this.options.onError?.(err);
				res.writeHead(500).end();
			}
		});
	}
}
