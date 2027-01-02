{
  description = "Tools of this project: `nix develop -c <tool>`";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";
  outputs =
    { nixpkgs, ... }:
    let
      pkgs = nixpkgs.legacyPackages.x86_64-linux;
    in
    {
      devShells.x86_64-linux.default = pkgs.mkShellNoCC {
        packages = with pkgs; [
          bun
          reuse
          treefmt
          prettier
          shfmt
          nixfmt
          shellcheck
          yamllint
          markdownlint-cli2
          lychee
          hadolint
          actionlint
          zizmor
          deadnix
        ];
        # Every `nix develop -c` makes a folder of its own for temporary files and never
        # removes it. Each one collected a new compile cache of Node, and after days
        # /tmp was full. Without the folder, the tools use and share the normal one.
        shellHook = ''
          export TMPDIR="''${NIX_BUILD_TOP%/*}"
          export TMP="$TMPDIR" TEMP="$TMPDIR" TEMPDIR="$TMPDIR"
          rmdir "$NIX_BUILD_TOP" && unset NIX_BUILD_TOP
        '';
      };
    };
}
