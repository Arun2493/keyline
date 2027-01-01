#!/bin/bash
# Gets the two small free models that tell the news in our own words, and starts the writer. Only the workflows use this.
# Every file has its exact version and its checksum, so nobody can swap it for another one.
#   model.gguf      Gemma 4 E4B by Google (Apache 2.0), made small by ggml-org. It writes.
#   program.tar.gz  llama.cpp (MIT), the program that runs it.
#   model.onnx, tokenizer.json  ModernBERT-base-nli by tasksource (Apache 2.0), from onnx-community. It checks every sentence.
set -euo pipefail
mkdir -p ~/keyline-writer && cd ~/keyline-writer
hub=https://huggingface.co

real() {
  sha256sum -c - <<'LIST'
a555b900214b477d8880e7832e0b8925e139b0159640036b09fe472b6f2097f2  model.gguf
8122add46729d4a5a0a0f88cdcc8342d54bb48aa4c15ff851c673cc8b73da227  program.tar.gz
3377aac8fc0976d8a089c5032e74474e67b0675b16791134d5ea3051f7e4c0fb  model.onnx
05c5c40d6a7c23400de4486f6cb365b9a858de6da81bdcbfe1aff016d2a2cc23  tokenizer.json
LIST
}
get() { curl -fsSL --retry 3 -o "$1" "$2"; }
if ! real 2> /dev/null; then
  get model.gguf "$hub/ggml-org/gemma-4-E4B-it-GGUF/resolve/8903cb408c7df39cde2ed15fac397e6d7be92951/gemma-4-E4B-it-Q4_0.gguf"
  get program.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/b13893/llama-b13893-bin-ubuntu-x64.tar.gz
  agree="$hub/onnx-community/ModernBERT-base-nli-ONNX/resolve/257f45d1807508f060b054de8bd22ce03640ddd3"
  get model.onnx "$agree/onnx/model.onnx"
  get tokenizer.json "$agree/tokenizer.json"
  real || { cd ~ && rm -rf ~/keyline-writer; exit 1; }
fi

# The writer reads texts from all over the world. It gets a user of its own, who sees no keys and has no way out to the internet.
sudo mkdir -p /opt/writer/model
sudo tar -xzf program.tar.gz -C /opt/writer --strip-components=1
sudo mount --bind ~/keyline-writer /opt/writer/model
id writer > /dev/null 2>&1 || sudo useradd --system --no-create-home --shell /usr/sbin/nologin writer
for table in iptables ip6tables; do sudo "$table" -I OUTPUT -m owner --uid-owner writer ! -o lo -j REJECT; done
sudo -u writer env LD_LIBRARY_PATH=/opt/writer nohup /opt/writer/llama-server --model /opt/writer/model/model.gguf --threads 4 --ctx-size 4096 --parallel 1 --swa-full \
  --jinja --reasoning-budget 0 --host 127.0.0.1 --port 8088 --no-webui > /tmp/writer.log 2>&1 &
for _ in $(seq 1 60); do
  curl -fsS http://127.0.0.1:8088/health > /dev/null 2>&1 && { echo 'The writer is ready.'; exit 0; }
  sleep 2
done
tail -20 /tmp/writer.log
exit 1
