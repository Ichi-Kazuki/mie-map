"use client";

import { useEffect, useRef, useState } from "react";
import { Box, RotateCcw } from "lucide-react";

type IndoorSceneProps = {
  floor: "1F" | "2F";
  destinationName: string;
  onFallback: () => void;
};

export function IndoorScene({
  floor,
  destinationName,
  onFallback,
}: IndoorSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    let disposed = false;
    let cleanup = () => undefined;

    async function initializeScene() {
      if (!hostRef.current) {
        return;
      }

      try {
        const THREE = await import("three");
        const { OrbitControls } = await import(
          "three/examples/jsm/controls/OrbitControls.js"
        );
        if (disposed || !hostRef.current) {
          return;
        }

        const host = hostRef.current;
        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#edf3ed");
        scene.fog = new THREE.Fog("#edf3ed", 17, 33);

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: "low-power",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
        renderer.setSize(host.clientWidth, host.clientHeight);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.setAttribute("aria-hidden", "true");
        renderer.domElement.tabIndex = -1;
        host.appendChild(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(
          42,
          host.clientWidth / host.clientHeight,
          0.1,
          100,
        );
        const resetCamera = () => {
          camera.position.set(11, 11, 13);
          camera.lookAt(0, 1.8, 0);
        };
        resetCamera();
        resetCameraRef.current = resetCamera;

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.minPolarAngle = THREE.MathUtils.degToRad(25);
        controls.maxPolarAngle = THREE.MathUtils.degToRad(55);
        controls.minDistance = 9;
        controls.maxDistance = 24;
        controls.target.set(0, floor === "1F" ? 0.35 : 2.75, 0);
        controls.update();

        const ambient = new THREE.HemisphereLight("#ffffff", "#9aac9c", 2.4);
        scene.add(ambient);
        const directional = new THREE.DirectionalLight("#fff6e8", 2.2);
        directional.position.set(7, 12, 8);
        scene.add(directional);

        const grid = new THREE.GridHelper(28, 28, "#ccd8ce", "#dfe7df");
        grid.position.y = -0.21;
        scene.add(grid);

        const building = new THREE.Group();
        scene.add(building);

        const createFloor = (
          label: "1F" | "2F",
          y: number,
          isActive: boolean,
        ) => {
          const group = new THREE.Group();
          const opacity = isActive ? 0.96 : 0.2;
          const floorMaterial = new THREE.MeshStandardMaterial({
            color: isActive ? "#fdfefd" : "#aebcaf",
            transparent: true,
            opacity,
            roughness: 0.82,
          });
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(11.5, 0.32, 7.2),
            floorMaterial,
          );
          slab.position.y = y;
          group.add(slab);

          const wallMaterial = new THREE.MeshStandardMaterial({
            color: isActive ? "#dce8dd" : "#c7d2c9",
            transparent: true,
            opacity: isActive ? 0.78 : 0.13,
          });
          [
            { x: -5.55, z: 0, w: 0.18, d: 7.2 },
            { x: 5.55, z: 0, w: 0.18, d: 7.2 },
            { x: 0, z: -3.5, w: 11.2, d: 0.18 },
          ].forEach(({ x, z, w, d }) => {
            const wall = new THREE.Mesh(
              new THREE.BoxGeometry(w, 1.15, d),
              wallMaterial,
            );
            wall.position.set(x, y + 0.72, z);
            group.add(wall);
          });

          const labelCanvas = document.createElement("canvas");
          labelCanvas.width = 192;
          labelCanvas.height = 96;
          const context = labelCanvas.getContext("2d");
          if (context) {
            context.fillStyle = isActive ? "#236b3d" : "#7a887e";
            context.font = "700 52px sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(label, 96, 48);
          }
          const labelTexture = new THREE.CanvasTexture(labelCanvas);
          const labelSprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: labelTexture,
              transparent: true,
              opacity: isActive ? 1 : 0.42,
            }),
          );
          labelSprite.scale.set(1.8, 0.9, 1);
          labelSprite.position.set(-6.5, y + 0.5, 2.4);
          group.add(labelSprite);

          building.add(group);
        };

        createFloor("1F", 0, floor === "1F");
        createFloor("2F", 2.45, floor === "2F");

        const glassMaterial = new THREE.MeshPhysicalMaterial({
          color: "#b9d8ca",
          transparent: true,
          opacity: 0.22,
          roughness: 0.2,
          transmission: 0.25,
        });
        const glassWall = new THREE.Mesh(
          new THREE.BoxGeometry(11.3, 4.7, 0.08),
          glassMaterial,
        );
        glassWall.position.set(0, 2.25, 3.45);
        building.add(glassWall);

        const elevatorMaterial = new THREE.MeshStandardMaterial({
          color: "#236b3d",
          roughness: 0.6,
        });
        const elevator = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 5.25, 1.5),
          elevatorMaterial,
        );
        elevator.position.set(1.6, 2.25, -1.65);
        building.add(elevator);

        const routeY = floor === "1F" ? 0.25 : 2.7;
        const routePoints =
          floor === "1F"
            ? [
                new THREE.Vector3(-4.7, routeY, 2.1),
                new THREE.Vector3(-2.3, routeY, 1.2),
                new THREE.Vector3(-0.2, routeY, 0.1),
                new THREE.Vector3(1.6, routeY, -1.05),
              ]
            : [
                new THREE.Vector3(1.6, routeY, -1.05),
                new THREE.Vector3(2.7, routeY, 0),
                new THREE.Vector3(3.85, routeY, 1.7),
                new THREE.Vector3(4.7, routeY, 2.15),
              ];
        const routeGeometry = new THREE.BufferGeometry().setFromPoints(
          routePoints,
        );
        const routeMaterial = new THREE.LineBasicMaterial({
          color: "#e88a16",
          linewidth: 6,
        });
        const routeLine = new THREE.Line(routeGeometry, routeMaterial);
        building.add(routeLine);

        routePoints.slice(1, -1).forEach((point) => {
          const arrow = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.48, 8),
            new THREE.MeshStandardMaterial({ color: "#e88a16" }),
          );
          arrow.rotation.z = -Math.PI / 2;
          arrow.position.copy(point);
          arrow.position.y += 0.12;
          building.add(arrow);
        });

        const startMarker = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.38, 18),
          new THREE.MeshStandardMaterial({ color: "#236b3d" }),
        );
        startMarker.position.copy(routePoints[0]);
        startMarker.position.y += 0.24;
        building.add(startMarker);

        const destinationMarker = new THREE.Mesh(
          new THREE.SphereGeometry(0.31, 18, 18),
          new THREE.MeshStandardMaterial({ color: "#e88a16" }),
        );
        destinationMarker.position.copy(routePoints[routePoints.length - 1]);
        destinationMarker.position.y += 0.32;
        building.add(destinationMarker);

        const resizeObserver = new ResizeObserver(() => {
          if (!host.clientWidth || !host.clientHeight) {
            return;
          }
          camera.aspect = host.clientWidth / host.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(host.clientWidth, host.clientHeight);
        });
        resizeObserver.observe(host);

        let animationFrame = 0;
        const render = () => {
          if (document.visibilityState === "visible") {
            controls.update();
            renderer.render(scene, camera);
          }
          animationFrame = window.requestAnimationFrame(render);
        };
        render();

        renderer.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            onFallback();
          },
          { once: true },
        );

        setStatus("ready");

        cleanup = () => {
          window.cancelAnimationFrame(animationFrame);
          resizeObserver.disconnect();
          controls.dispose();
          scene.traverse((object) => {
            if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
              object.geometry.dispose();
              const material = object.material;
              if (Array.isArray(material)) {
                material.forEach((item) => item.dispose());
              } else {
                material.dispose();
              }
            }
            if (object instanceof THREE.Sprite) {
              object.material.map?.dispose();
              object.material.dispose();
            }
          });
          renderer.dispose();
          renderer.forceContextLoss();
          renderer.domElement.remove();
        };
      } catch {
        if (!disposed) {
          onFallback();
        }
      }
    }

    void initializeScene();

    return () => {
      disposed = true;
      cleanup();
      resetCameraRef.current = null;
    };
  }, [floor, onFallback]);

  return (
    <section className="indoor-stage" aria-label="屋内3D案内図">
      <div ref={hostRef} className="three-host" aria-hidden="true" />
      {status === "loading" && (
        <div className="indoor-loading" role="status">
          <Box size={24} aria-hidden="true" />
          屋内マップを準備しています
        </div>
      )}
      <div className="floor-indicator">
        <span>表示中</span>
        <strong>{floor}</strong>
      </div>
      <div className="indoor-destination-chip">
        <span className="indoor-destination-chip__dot" />
        {destinationName}
      </div>
      <button
        type="button"
        className="camera-reset"
        onClick={() => {
          resetCameraRef.current?.();
        }}
      >
        <RotateCcw size={17} aria-hidden="true" />
        案内位置へ戻る
      </button>
    </section>
  );
}
