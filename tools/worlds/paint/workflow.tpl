name: fletch-paint-worlds
# The 25 worlds of Fletch, repainted in the look of an animated film by free, open models, without a graphics chip.
# Written by go.sh from workflow.tpl: every name in the matrix is a script jobs/NAME.sh that runs on a machine of its own.
# Every finished picture is kept at once on the branch fletch-worlds-out/NAME.
on:
  push:
    branches: [fletch-worlds-in]
    paths: [run.txt]
permissions:
  contents: write
jobs:
  paint:
    runs-on: ubuntu-latest
    timeout-minutes: 355
    strategy:
      fail-fast: false
      max-parallel: @MANY@
      matrix:
        item: [@ITEMS@]
    env:
      JOB: ${{ matrix.item }}
      TOKEN: ${{ github.token }}
      SDREV: 400a530
    steps:
      - uses: actions/checkout@v4
      - name: Room
        run: |
          (sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc /usr/share/swift /opt/hostedtoolcache/CodeQL &) || true
          sudo swapoff -a; sudo fallocate -l 16G /swap2 && sudo chmod 600 /swap2 && sudo mkswap /swap2 > /dev/null && sudo swapon /swap2
          lscpu | grep "Model name"; free -g | sed -n 2,3p
          if grep -q avx512_vnni /proc/cpuinfo; then echo "KIND=z512" >> "$GITHUB_ENV"; else echo "KIND=a256" >> "$GITHUB_ENV"; fi
      - name: Program kept from an earlier run
        id: c
        uses: actions/cache/restore@v4
        with:
          path: sdbin
          key: sdbin-${{ env.SDREV }}-${{ env.KIND }}-2
      - name: Build it
        if: steps.c.outputs.cache-hit != 'true'
        run: |
          git clone -q --filter=blob:none https://github.com/leejet/stable-diffusion.cpp s && cd s && git checkout -q $SDREV && git submodule update -q --init --depth 1 --recursive
          F="-DGGML_NATIVE=OFF -DGGML_SSE42=ON -DGGML_AVX=ON -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_BMI2=ON -DGGML_LLAMAFILE=ON"
          [ $KIND = z512 ] && F="$F -DGGML_AVX512=ON -DGGML_AVX512_VBMI=ON -DGGML_AVX512_VNNI=ON"
          cmake -S . -B build -DCMAKE_BUILD_TYPE=Release $F -DSD_WEBM=OFF > /tmp/cmake.log 2>&1 || (tail -30 /tmp/cmake.log; exit 1)
          grep -iE "llamafile|avx|flags" /tmp/cmake.log | head
          cmake --build build --target sd-cli -j 4 > /tmp/build.log 2>&1 || (tail -40 /tmp/build.log; exit 1)
          mkdir -p ../sdbin && cp build/bin/sd-cli ../sdbin/ && strip ../sdbin/sd-cli; ls -la ../sdbin; cd .. && rm -rf s
      - name: Keep the program
        if: steps.c.outputs.cache-hit != 'true'
        uses: actions/cache/save@v4
        with:
          path: sdbin
          key: sdbin-${{ env.SDREV }}-${{ env.KIND }}-2
      - name: Work
        run: |
          pip install -q pillow numpy opencv-python-headless 2>&1 | tail -1
          mkdir -p out m; if [ -f jobs/$JOB.sh ]; then . ./lib.sh; . jobs/$JOB.sh 2>&1 | tee -a out/job.log; keep "the end"; else bash worker.sh; fi
