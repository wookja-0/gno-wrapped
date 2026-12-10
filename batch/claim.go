package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"math/bits"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// Claims: a season's personas and achievements folded into one Merkle root, which the yearbook realm
// (gno/r/wrapped) keeps on chain. An address signs the yearbook with its leaf and proof; the realm
// rebuilds the leaf from the caller's address, so no one can sign with another address's recap.
// The tree is Tendermint's simple Merkle tree, the one Gno's crypto/merkle verifies:
// leaf = sha256(0x00 | leaf), node = sha256(0x01 | left | right), split at the largest power of two
// below the size.

// claimEntry is one address's part of a snapshot, served by the API as GET /v1/{season}/{address}/claim.
// Persona, Achievements, Index, Total and Proof are Sign's arguments as they are.
type claimEntry struct {
	Season       string `json:"season"`
	Root         string `json:"root"`
	DataAsOf     string `json:"dataAsOf"`
	Persona      string `json:"persona"`
	Achievements string `json:"achievements"` // sorted ids, comma-joined
	Index        int    `json:"index"`
	Total        int    `json:"total"`
	Proof        string `json:"proof"` // sibling hashes, hex, nearest first
}

// claim snapshots the built recaps (out/<season>/<xx>.json) into a tree: out/<season>/claim/<xx>.json
// holds each address's claimEntry and out/<season>/claim/root.json the root. The build never writes
// claim/, so a snapshot stays until the next `wrapped claim`; post its root with the realm's SetRoot,
// or no proof from it will verify.
func claim(c config) error {
	dir := filepath.Join(c.DataDir, "out", season.ID)
	shards, err := filepath.Glob(filepath.Join(dir, "??.json"))
	if err != nil {
		return err
	}
	type recap struct {
		DataAsOf     string                `json:"dataAsOf"`
		Persona      struct{ ID string }   `json:"persona"`
		Achievements []struct{ ID string } `json:"achievements"`
	}
	recaps := map[string]recap{}
	for _, path := range shards {
		b, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		var m map[string]recap
		if err := json.Unmarshal(b, &m); err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
		for addr, r := range m {
			recaps[addr] = r
		}
	}
	if len(recaps) == 0 {
		return fmt.Errorf("no recaps in %s: run `wrapped build` first", dir)
	}

	addrs := make([]string, 0, len(recaps))
	for addr := range recaps {
		addrs = append(addrs, addr)
	}
	sort.Strings(addrs)
	leaves := make([][]byte, len(addrs))
	ids := make([][]string, len(addrs))
	asOf := ""
	for i, addr := range addrs {
		r := recaps[addr]
		for _, a := range r.Achievements {
			ids[i] = append(ids[i], a.ID)
		}
		sort.Strings(ids[i])
		leaves[i] = claimLeaf(season.ID, addr, r.Persona.ID, ids[i])
		asOf = max(asOf, r.DataAsOf)
	}
	root, proofs := merkleTree(leaves)
	rootHex := hex.EncodeToString(root)

	out := map[string]map[string]claimEntry{}
	for i, addr := range addrs {
		key := shardKey(addr)
		if out[key] == nil {
			out[key] = map[string]claimEntry{}
		}
		var proof strings.Builder
		for _, h := range proofs[i] {
			proof.WriteString(hex.EncodeToString(h))
		}
		out[key][addr] = claimEntry{
			Season: season.ID, Root: rootHex, DataAsOf: asOf, Persona: recaps[addr].Persona.ID,
			Achievements: strings.Join(ids[i], ","), Index: i, Total: len(addrs), Proof: proof.String(),
		}
	}
	claimDir := filepath.Join(dir, "claim")
	if err := os.MkdirAll(claimDir, 0o755); err != nil {
		return err
	}
	for key, m := range out {
		b, _ := json.Marshal(m)
		if err := writeFileAtomic(filepath.Join(claimDir, key+".json"), b); err != nil {
			return err
		}
	}
	b, _ := json.MarshalIndent(map[string]any{"season": season.ID, "root": rootHex, "dataAsOf": asOf, "total": len(addrs)}, "", "  ")
	if err := writeFileAtomic(filepath.Join(claimDir, "root.json"), b); err != nil {
		return err
	}
	log.Printf("claim: root %s over %d addresses, data as of %s; post it with SetRoot(%q, root, %q, final)", rootHex, len(addrs), asOf, season.ID, asOf)
	return nil
}

// claimLeaf is what an address proves: "season|address|persona|ids", achievement ids sorted and
// comma-joined. The realm builds the same bytes, so this format is part of its interface.
func claimLeaf(season, addr, persona string, achievements []string) []byte {
	ids := append([]string{}, achievements...)
	sort.Strings(ids)
	return []byte(season + "|" + addr + "|" + persona + "|" + strings.Join(ids, ","))
}

// merkleTree returns the root and, for each leaf, its sibling hashes from the leaf up (nearest
// first), the order crypto/merkle's VerifySimpleProof takes them in.
func merkleTree(leaves [][]byte) (root []byte, proofs [][][]byte) {
	if len(leaves) == 0 {
		return nil, nil
	}
	proofs = make([][][]byte, len(leaves))
	var build func(lo, hi int) []byte
	build = func(lo, hi int) []byte {
		if hi-lo == 1 {
			return hashLeaf(leaves[lo])
		}
		mid := lo + splitPoint(hi-lo)
		left, right := build(lo, mid), build(mid, hi)
		for i := lo; i < mid; i++ {
			proofs[i] = append(proofs[i], right)
		}
		for i := mid; i < hi; i++ {
			proofs[i] = append(proofs[i], left)
		}
		return hashInner(left, right)
	}
	return build(0, len(leaves)), proofs
}

func hashLeaf(leaf []byte) []byte {
	s := sha256.Sum256(append([]byte{0x00}, leaf...))
	return s[:]
}

func hashInner(left, right []byte) []byte {
	s := sha256.Sum256(append(append([]byte{0x01}, left...), right...))
	return s[:]
}

// splitPoint: the largest power of two strictly below n (n ≥ 2).
func splitPoint(n int) int {
	k := 1 << (bits.Len(uint(n)) - 1)
	if k == n {
		k >>= 1
	}
	return k
}
