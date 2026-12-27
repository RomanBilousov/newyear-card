import * as T from '../vendor/three.module.min.js';
import { ballRadius } from './ornament-mounts.js';

export function keepsake(tree, warm, mount) {
  const ball = new T.Mesh(
    new T.SphereGeometry(ballRadius, 40, 28),
    new T.MeshPhysicalMaterial({
      color: warm ? 0x970e25 : 0x075770,
      roughness: 0.18,
      metalness: 0.52,
      emissive: warm ? 0x35030c : 0x002337,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
    }),
  );
  ball.position.copy(mount.position);
  ball.scale.setScalar(mount.scale);
  const cap = new T.Mesh(tree.capGeo, tree.capMat);
  cap.position.y = ballRadius;
  ball.add(cap);
  for (const sign of [-1, 1]) {
    const rim = new T.Mesh(new T.TorusGeometry(0.094, 0.0035, 8, 40), tree.capMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = sign * 0.068;
    ball.add(rim);
  }
  tree.treeGroup.add(ball);
  return ball;
}

// Вращение вокруг точки на ветке. Исходные матрицы восстанавливаются точно,
// в том числе при нескольких последовательных касаниях одной игрушки.
export class OrnamentMotion {
  constructor(scene) {
    this.scene = scene;
    this.swings = new Map();
    this.mark = document.getElementById('monogram');
    this.point = new T.Vector3();
  }

  tap(needleDistance) {
    const s = this.scene;
    const objects = [s.keepsake, s.baubles, ...s.userBaubles.map((u) => u.grp.children[0])];
    const [hit] = s.raycaster.intersectObjects(objects, false);
    if (!hit || hit.distance > needleDistance + 0.12) return false;
    const { object, instanceId } = hit;
    const position = s.treeGroup.worldToLocal(hit.point.clone());
    const key = instanceId ?? object;
    const id = instanceId ?? objects.indexOf(object) + s.baubles.count;
    const personal = object === s.keepsake;
    s.onChime?.(id, position.y, personal);
    if (!s.motion.matches) {
      let swing = this.swings.get(key);
      if (!swing) {
        const pivot = new T.Vector3();
        const pose = new T.Matrix4(),
          cap = new T.Matrix4();
        const extra = personal ? null : s.userBaubles.find((u) => u.grp === object.parent);
        if (instanceId !== undefined) {
          s.baubles.getMatrixAt(instanceId, pose);
          s.caps.getMatrixAt(instanceId, cap);
          pivot.setFromMatrixPosition(cap);
          pivot.y += 0.016 * cap.elements[5];
        } else {
          const grp = extra?.grp ?? object;
          if (extra) {
            extra.age = 1;
            grp.position.y = extra.anchorY - extra.drop;
            grp.scale.setScalar(extra.scale);
          }
          grp.updateMatrix();
          pose.copy(grp.matrix);
          pivot.copy(grp.position);
          pivot.y += (ballRadius + 0.016) * grp.scale.y;
        }
        const shine = new T.Sprite(
          new T.SpriteMaterial({
            map: s.starFlareTex,
            blending: T.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          }),
        );
        s.treeGroup.add(shine);
        swing = { pivot, pose, cap, shine, id, grp: extra?.grp ?? object, instanceId };
        this.swings.set(key, swing);
      }
      swing.start = performance.now();
      swing.touch = position;
    }
    return true;
  }

  update(now) {
    const s = this.scene;
    for (const [key, item] of this.swings) {
      const { pose, cap, pivot, grp, shine, instanceId, id, touch } = item;
      const t = (now - item.start) / 1000;
      const done = t >= 2 || s.motion.matches;
      const angle = done ? 0 : Math.sin(t * (10 + (id % 5))) * 0.67 * Math.exp(-2.05 * t);
      const axis = new T.Vector3(-Math.sin(s.state.rotY), 0, Math.cos(s.state.rotY));
      const m = new T.Matrix4().makeRotationAxis(axis, angle);
      m.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(m)));
      if (instanceId !== undefined) {
        s.baubles.setMatrixAt(instanceId, done ? pose : pose.clone().premultiply(m));
        s.caps.setMatrixAt(instanceId, done ? cap : cap.clone().premultiply(m));
        s.baubles.instanceMatrix.needsUpdate = s.caps.instanceMatrix.needsUpdate = true;
      } else {
        pose.clone().premultiply(m).decompose(grp.position, grp.quaternion, grp.scale);
      }
      shine.position.copy(touch).applyMatrix4(m);
      shine.scale.setScalar(0.35 + 0.22 * Math.cos(t * 16));
      shine.material.opacity = Math.max(0, 1 - t * 0.65);
      if (done) {
        shine.removeFromParent();
        shine.material.dispose();
        this.swings.delete(key);
      }
    }
    const { cssWidth: w, cssHeight: h } = s.state;
    const p = s.keepsake.getWorldPosition(this.point);
    const size =
      (ballRadius * s.keepsake.scale.x * h * s.camera.projectionMatrix.elements[5]) /
      p.distanceTo(s.camera.position);
    this.mark.hidden = p.z < 0.6 || !!s.reveal.gift;
    if (!this.mark.hidden) {
      p.project(s.camera);
      const x = (p.x + 1) * w / 2, y = (1 - p.y) * h / 2;
      this.mark.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${size / 100})`;
    }
  }
}
