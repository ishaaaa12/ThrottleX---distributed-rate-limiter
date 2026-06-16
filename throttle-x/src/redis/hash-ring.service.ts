import { Injectable } from '@nestjs/common';
import murmurhash from 'murmurhash';

@Injectable()
export class HashRingService {
    private readonly ring = new Map<number, string>();

    private readonly sortedHashes: number[] = [];
    private readonly VIRTUAL_NODES = 100;

    addNode(nodeId: string,) {
        for (let i = 0; i < this.VIRTUAL_NODES; i++) {
            const virtualNode = `${nodeId}#${i}`;

            const hash = murmurhash.v3(virtualNode,);

            this.ring.set(
                hash,
                nodeId,
            );

            this.sortedHashes.push(
                hash,
            );
        }

        this.sortedHashes.sort(
            (a, b) => a - b,
        );
    }

    getNode(key: string,): string {
        const hash = murmurhash.v3(key);

        for (const nodeHash of this.sortedHashes) {
            if (hash <= nodeHash) {
                const nodeId = this.ring.get(nodeHash);
                if (nodeId)
                    return nodeId;
            }
        }

        const fallbackNode = this.ring.get(
            this.sortedHashes[0],
        );

        if (!fallbackNode) {
            throw new Error(
                'Hash ring is empty',
            );
        }

        return fallbackNode;
    }

    getOrderedNodes(key: string): string[] {
        if (this.sortedHashes.length === 0) {
            return [];
        }

        const hash = murmurhash.v3(key);

        let startIndex = this.sortedHashes.findIndex(
            (nodeHash) => nodeHash >= hash,
        );

        if (startIndex === -1) {
            startIndex = 0;
        }

        const orderedNodes: string[] = [];

        for (let i = startIndex; i < this.sortedHashes.length; i++) {
            const nodeHash = this.sortedHashes[i];
            const nodeId = this.ring.get(nodeHash);
            if (nodeId && !orderedNodes.includes(nodeId)) {
                orderedNodes.push(nodeId);
            }
        }

        for (let i = 0; i < startIndex; i++) {
            const nodeHash = this.sortedHashes[i];
            const nodeId = this.ring.get(nodeHash);
            if (nodeId && !orderedNodes.includes(nodeId)) {
                orderedNodes.push(nodeId);
            }
        }

        return orderedNodes;
    }

    getAllNodes(): string[] {
        return [...new Set(
            this.ring.values(),
        )];
    }

    removeNode(nodeId: string) {
        for (const [hash, node] of this.ring.entries()) {
            if (node === nodeId) {
                this.ring.delete(hash);

                const index = this.sortedHashes.indexOf(hash,);

                if (index > -1) {
                    this.sortedHashes.splice(index, 1);
                }
            }
        }
    }
}