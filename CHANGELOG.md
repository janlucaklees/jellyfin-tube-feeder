# Changelog

## [0.2.0](https://github.com/janlucaklees/jellyfin-tube-feeder/compare/v0.1.0...v0.2.0) (2027-01-02)


### Features

* accepted Spotify song links, tagged from Spotify ([d6ebecc](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/d6ebecc52733a6b520a6719d0fc94654f2272c4d))
* added a benchmark scoring AI tagging on real videos ([001e208](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/001e20819ea1ab78a6f33338b34d7ed95d725acd))
* added AI tagging and MP3 records carrying the app's state ([71882bb](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/71882bbaa2dca773b10629647daecdf0bffd08eb))
* added CI publishing the image and the StorageBaby contract ([be22893](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/be228934dddb51aa4a632f3eab6f61e634880307))
* added natatube CLI turning a YouTube link into a tagged MP3 ([9c287e7](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/9c287e713f2ab668f2573ab4a264097f9f6d54b8))
* added the library module placing songs in Jellyfin's layout ([04044c8](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/04044c8fb6b51c70f1845810ba524bc6218cc400))
* added the pipeline running pasted links into the library ([2e9bbbc](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/2e9bbbcc68d7350da7e21a17e6df986594333320))
* added the SolidJS 2 page for pasting links and editing songs ([ad12cde](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/ad12cdea05030765617c9bf7abd9e79ffe1a9eb2))
* added the web server with song index, live events and edits ([fa7c0aa](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/fa7c0aaf6642c4a7dacc27e719984f7f99ef1bee))
* added the YouTube module reading links from pasted text ([8ac4554](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/8ac4554fdfebd203bacec6a5b7e82737013d0f5d))
* ask the host's shared Ollama for the tags ([1d3249d](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/1d3249d835c7a2859cae84356c61adc252fa64c8))
* ask the host's shared Ollama for the tags ([bfd6fa2](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/bfd6fa2e3d6faef1493b29cfcfc4374df158ab04))
* reported every changed song to Jellyfin so it shows up at once ([7f47ee2](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/7f47ee2f6fa937b95afe06d10e1cf231ead127c0))
* started processing a link as soon as it is pasted or typed ([7e0ccb5](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/7e0ccb5edcdaf961244d139f2df24e8e1961b973))
* stop songs from entering the library twice ([28b49a4](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/28b49a4ffd8fd699d6a4d3928de4d9ad2a7afe3d))
* stop songs from entering the library twice ([9ee5645](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/9ee5645d6d6817aad817ef4fc432c0bcdca8f95e))


### Bug Fixes

* call the app Jellyfin Tube Feeder wherever people read its name ([5f5cfc1](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/5f5cfc15ca8271ec37c18c81c318303f259ac7c8))
* copied the shared link parser into the UI build stage ([4fb4481](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/4fb44815b4cedb7776a82a973fe4917d0bb5a8ee))
* kept the queue, names and unsaved edits intact after review findings ([007b5e7](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/007b5e7c2102029cf35d21975ddc710c25e56b13))
* load the page again under mise run dev ([c37cf49](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/c37cf493bc8baf414d13bacd498f4c206973b5f0))
* make live fields and buttons look live, disabled ones look off ([99aa0d1](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/99aa0d1e168b1fe0794104ed8d3496cce440d988))
* make live fields and buttons look live, disabled ones look off ([65dd4c5](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/65dd4c5a6bdc52d0cb3ee95d4bde10b637e45283))
* send the hot-reload UI's API calls to its own checkout's app ([d6e3f73](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/d6e3f73387a775a9ad3bba688ffe463c5dca6c72))
* ship the current yt-dlp instead of a cached old one ([4233b97](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/4233b978bbc11c684f3d0a356500e8a1b43c1a73))
* ship the current yt-dlp instead of a cached old one ([78520cb](https://github.com/janlucaklees/jellyfin-tube-feeder/commit/78520cb857672c36303f3fd78fea4c288db757b7))
